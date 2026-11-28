"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CertificatesService = void 0;
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
const CERTIFICATES_BUCKET = 'digital-certificates';
class CertificatesService {
    async listUserCertificates(userId) {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('handover_certificates')
            .select(`
        id,
        handover_id,
        certificate_code,
        certificate_hash,
        pdf_url,
        issued_at,
        handover:handovers!inner (
          id,
          handover_code,
          buyer_id,
          seller_id,
          completed_at,
          listing:listings (
            id,
            title,
            price_mxn
          )
        )
      `)
            .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`, { referencedTable: 'handovers' })
            .order('issued_at', { ascending: false });
        if (error) {
            throw new app_errors_js_1.AppError('Error al consultar las actas digitales', 500, 'CERTIFICATES_FETCH_ERROR', error);
        }
        return (data ?? []).map((row) => {
            const handover = (Array.isArray(row.handover)
                ? row.handover[0]
                : row.handover);
            return {
                id: row.id,
                handover_id: row.handover_id,
                certificate_code: row.certificate_code,
                certificate_hash: row.certificate_hash,
                issued_at: row.issued_at,
                role: handover?.buyer_id === userId ? 'Comprador' : 'Vendedor',
                handover_code: handover?.handover_code ?? null,
                listing: handover?.listing ?? null,
            };
        });
    }
    async getCertificateByHandoverId(userId, handoverId) {
        const { data: handover, error: handoverErr } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .select('id, buyer_id, seller_id, status')
            .eq('id', handoverId)
            .single();
        if (handoverErr || !handover) {
            throw new app_errors_js_1.AppError('Traspaso no encontrado', 404, 'HANDOVER_NOT_FOUND');
        }
        if (handover.buyer_id !== userId && handover.seller_id !== userId) {
            throw new app_errors_js_1.AppError('No tienes permiso para consultar esta acta digital', 403, 'FORBIDDEN');
        }
        const { data: certificate, error: certErr } = await supabase_js_1.supabaseAdmin
            .from('handover_certificates')
            .select('*')
            .eq('handover_id', handoverId)
            .single();
        if (certErr || !certificate) {
            throw new app_errors_js_1.AppError('Acta digital aún no emitida para este traspaso', 404, 'CERTIFICATE_NOT_FOUND');
        }
        let signedPdfUrl = null;
        if (certificate.pdf_url) {
            if (certificate.pdf_url.startsWith('http')) {
                signedPdfUrl = certificate.pdf_url;
            }
            else {
                const { data: signedData } = await supabase_js_1.supabaseAdmin.storage
                    .from(CERTIFICATES_BUCKET)
                    .createSignedUrl(certificate.pdf_url, 3600);
                signedPdfUrl = signedData?.signedUrl ?? null;
            }
        }
        return {
            ...certificate,
            signed_pdf_url: signedPdfUrl,
            viewer_role: handover.buyer_id === userId ? 'Comprador' : 'Vendedor',
        };
    }
}
exports.CertificatesService = CertificatesService;
