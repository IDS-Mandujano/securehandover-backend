"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdentityService = void 0;
const node_crypto_1 = require("node:crypto");
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
const BUCKET = 'identity-documents';
class IdentityService {
    async getStatus(userId) {
        const { data: profile } = await supabase_js_1.supabaseAdmin
            .from('profiles')
            .select('is_identity_verified')
            .eq('id', userId)
            .single();
        const { data: latestVerification } = await supabase_js_1.supabaseAdmin
            .from('identity_verifications')
            .select('id, id_type, status, rejection_reason, verified_at, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
        return {
            is_verified: Boolean(profile?.is_identity_verified),
            status: latestVerification?.status ?? 'unsubmitted',
            verification: latestVerification ?? null,
        };
    }
    async createUploadUrls(userId, ext) {
        const batchId = (0, node_crypto_1.randomUUID)();
        const paths = {
            front_path: `${userId}/${batchId}/front.${ext}`,
            back_path: `${userId}/${batchId}/back.${ext}`,
            selfie_path: `${userId}/${batchId}/selfie.${ext}`,
        };
        const [frontRes, backRes, selfieRes] = await Promise.all([
            supabase_js_1.supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(paths.front_path),
            supabase_js_1.supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(paths.back_path),
            supabase_js_1.supabaseAdmin.storage.from(BUCKET).createSignedUploadUrl(paths.selfie_path),
        ]);
        if (frontRes.error || backRes.error || selfieRes.error) {
            throw new app_errors_js_1.AppError('No se pudieron generar las URLs firmadas para KYC', 500, 'STORAGE_SIGNED_URL_ERROR');
        }
        return {
            bucket: BUCKET,
            expires_in_seconds: 7200,
            uploads: {
                front: { path: paths.front_path, signed_url: frontRes.data.signedUrl, token: frontRes.data.token },
                back: { path: paths.back_path, signed_url: backRes.data.signedUrl, token: backRes.data.token },
                selfie: { path: paths.selfie_path, signed_url: selfieRes.data.signedUrl, token: selfieRes.data.token },
            },
        };
    }
    async submitVerification(userId, payload) {
        const paths = [payload.front_path, payload.back_path, payload.selfie_path];
        if (paths.some((p) => !p.startsWith(`${userId}/`))) {
            throw new app_errors_js_1.AppError('Rutas de documentos inválidas para este usuario', 403, 'FORBIDDEN_DOCUMENT_PATH');
        }
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('identity_verifications')
            .insert({
            user_id: userId,
            id_type: payload.id_type,
            curp: payload.curp ?? null,
            front_doc_path: payload.front_path,
            back_doc_path: payload.back_path,
            selfie_path: payload.selfie_path,
            status: 'in_review',
        })
            .select('id, status, id_type, created_at')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudo registrar la solicitud de verificación', 400, 'KYC_SUBMIT_FAILED', error);
        }
        return data;
    }
}
exports.IdentityService = IdentityService;
