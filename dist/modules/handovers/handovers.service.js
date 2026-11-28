"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HandoversService = void 0;
const node_crypto_1 = require("node:crypto");
const env_js_1 = require("../../config/env.js");
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
const geo_util_js_1 = require("../../shared/utils/geo.util.js");
const crypto_util_js_1 = require("../../shared/utils/crypto.util.js");
const EVIDENCE_BUCKET = 'handover-evidence';
class HandoversService {
    async getAuthorizedHandover(userId, handoverId) {
        const { data: handover, error } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .select(`
        *,
        listing:listings (id, title, category, condition, price_mxn, location_zone),
        offer:offers (id, offer_amount, custody_fee, total_amount, payment_method),
        buyer:profiles!handovers_buyer_id_fkey (id, visible_name, full_name, reputation_rating, is_identity_verified),
        seller:profiles!handovers_seller_id_fkey (id, visible_name, full_name, reputation_rating, is_identity_verified)
      `)
            .eq('id', handoverId)
            .single();
        if (error || !handover) {
            throw new app_errors_js_1.AppError('Traspaso no encontrado', 404, 'HANDOVER_NOT_FOUND');
        }
        if (handover.buyer_id !== userId && handover.seller_id !== userId) {
            throw new app_errors_js_1.AppError('No eres participante de este traspaso', 403, 'FORBIDDEN');
        }
        return handover;
    }
    assertNotFrozenOrCompleted(handover) {
        if (handover.status === 'disputed_frozen') {
            throw new app_errors_js_1.AppError('Este traspaso está congelado por disputa y requiere revisión', 423, 'HANDOVER_FROZEN');
        }
        if (handover.status === 'completed') {
            throw new app_errors_js_1.AppError('Este traspaso ya ha sido finalizado', 409, 'HANDOVER_ALREADY_COMPLETED');
        }
    }
    async listUserHandovers(userId, status) {
        let query = supabase_js_1.supabaseAdmin
            .from('handovers')
            .select(`
        id,
        handover_code,
        current_step,
        status,
        public_meeting_point,
        buyer_gps_verified,
        seller_gps_verified,
        created_at,
        completed_at,
        listing:listings (id, title, price_mxn, location_zone),
        buyer:profiles!handovers_buyer_id_fkey (id, visible_name, avatar_url),
        seller:profiles!handovers_seller_id_fkey (id, visible_name, avatar_url)
      `)
            .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
            .order('created_at', { ascending: false });
        if (status) {
            query = query.eq('status', status);
        }
        const { data, error } = await query;
        if (error) {
            throw new app_errors_js_1.AppError('Error al listar traspasos', 500, 'HANDOVERS_FETCH_ERROR', error);
        }
        return data ?? [];
    }
    async getById(userId, handoverId) {
        return this.getAuthorizedHandover(userId, handoverId);
    }
    async createEvidenceUploadUrl(userId, handoverId, fileType, ext) {
        const handover = await this.getAuthorizedHandover(userId, handoverId);
        this.assertNotFrozenOrCompleted(handover);
        const path = `${handoverId}/${fileType}-${userId}-${(0, node_crypto_1.randomUUID)()}.${ext}`;
        const { data, error } = await supabase_js_1.supabaseAdmin.storage.from(EVIDENCE_BUCKET).createSignedUploadUrl(path);
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudo generar URL de subida para evidencia', 500, 'STORAGE_SIGNED_URL_ERROR');
        }
        return {
            bucket: EVIDENCE_BUCKET,
            path,
            signed_url: data.signedUrl,
            token: data.token,
        };
    }
    async step1VerifyGps(userId, handoverId, coords) {
        const handover = await this.getAuthorizedHandover(userId, handoverId);
        this.assertNotFrozenOrCompleted(handover);
        const meetingPoint = handover.public_meeting_point;
        if (!meetingPoint) {
            throw new app_errors_js_1.AppError('Punto de encuentro no definido en el traspaso', 400, 'MEETING_POINT_MISSING');
        }
        const distanceMeters = (0, geo_util_js_1.calculateDistanceMeters)(coords.latitude, coords.longitude, meetingPoint.lat, meetingPoint.lng);
        const withinSafeZone = distanceMeters <= env_js_1.env.SAFE_ZONE_RADIUS_METERS;
        const isBuyer = handover.buyer_id === userId;
        const buyerVerified = isBuyer ? withinSafeZone || handover.buyer_gps_verified : handover.buyer_gps_verified;
        const sellerVerified = !isBuyer ? withinSafeZone || handover.seller_gps_verified : handover.seller_gps_verified;
        const bothArrived = Boolean(buyerVerified && sellerVerified);
        const nextStep = bothArrived ? Math.max(handover.current_step, 2) : 1;
        const nextStatus = bothArrived ? 'inspecting' : 'verifying_gps';
        const { error } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .update({
            buyer_gps_verified: buyerVerified,
            seller_gps_verified: sellerVerified,
            current_step: nextStep,
            status: nextStatus,
        })
            .eq('id', handoverId);
        if (error) {
            throw new app_errors_js_1.AppError('Error al registrar validación GPS', 500, 'GPS_UPDATE_FAILED', error);
        }
        return {
            within_safe_zone: withinSafeZone,
            distance_meters: distanceMeters,
            allowed_radius_meters: env_js_1.env.SAFE_ZONE_RADIUS_METERS,
            buyer_gps_verified: buyerVerified,
            seller_gps_verified: sellerVerified,
            partner_arrived: isBuyer ? sellerVerified : buyerVerified,
            current_step: nextStep,
            status: nextStatus,
        };
    }
    async step2ConfirmInspection(userId, handoverId, checklistPassed) {
        const handover = await this.getAuthorizedHandover(userId, handoverId);
        this.assertNotFrozenOrCompleted(handover);
        if (!checklistPassed) {
            throw new app_errors_js_1.AppError('La inspección física debe aprobarse para avanzar; si hay irregularidades, congela por disputa', 400, 'INSPECTION_NOT_PASSED');
        }
        const nextStep = Math.max(handover.current_step, 3);
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .update({
            inspection_passed: true,
            current_step: nextStep,
            status: 'inspecting',
        })
            .eq('id', handoverId)
            .select('id, handover_code, current_step, status, inspection_passed')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudo actualizar la inspección', 500, 'INSPECTION_UPDATE_FAILED', error);
        }
        return data;
    }
    async step3RegisterEvidence(userId, handoverId, photoUrls) {
        const handover = await this.getAuthorizedHandover(userId, handoverId);
        this.assertNotFrozenOrCompleted(handover);
        if (!handover.inspection_passed) {
            throw new app_errors_js_1.AppError('Debes aprobar la inspección física (Paso 2) antes de registrar evidencia', 409, 'INVALID_STEP_ORDER');
        }
        const existingPhotos = Array.isArray(handover.evidence_photos) ? handover.evidence_photos : [];
        const mergedPhotos = Array.from(new Set([...existingPhotos, ...photoUrls]));
        const nextStep = Math.max(handover.current_step, 4);
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .update({
            evidence_photos: mergedPhotos,
            current_step: nextStep,
            status: 'signing',
        })
            .eq('id', handoverId)
            .select('id, handover_code, current_step, status, evidence_photos')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudieron guardar las fotos de evidencia', 500, 'EVIDENCE_UPDATE_FAILED', error);
        }
        return data;
    }
    async step4VoiceSignatureAndComplete(userId, handoverId, payload) {
        const handover = await this.getAuthorizedHandover(userId, handoverId);
        this.assertNotFrozenOrCompleted(handover);
        if (handover.current_step < 4) {
            throw new app_errors_js_1.AppError('Completa la inspección y evidencia fotográfica antes de la firma de voz', 409, 'INVALID_STEP_ORDER');
        }
        const completedAt = new Date().toISOString();
        // 1. Finalizar el traspaso (Paso 5 / completed)
        const { error: updateErr } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .update({
            voice_declaration_path: payload.audio_url,
            current_step: 5,
            status: 'completed',
            completed_at: completedAt,
        })
            .eq('id', handoverId);
        if (updateErr) {
            throw new app_errors_js_1.AppError('Error al completar el traspaso', 500, 'HANDOVER_COMPLETE_FAILED', updateErr);
        }
        // 2. Marcar el anuncio como vendido (sold)
        await supabase_js_1.supabaseAdmin
            .from('listings')
            .update({ status: 'sold', updated_at: completedAt })
            .eq('id', handover.listing_id);
        // 3. Construir resumen y hash SHA-256 del Acta Digital Certificada
        const certificateCode = (0, crypto_util_js_1.generateCertificateCode)();
        const summaryData = {
            handover_id: handover.id,
            handover_code: handover.handover_code,
            certificate_code: certificateCode,
            completed_at: completedAt,
            listing: handover.listing,
            offer: handover.offer,
            buyer: handover.buyer,
            seller: handover.seller,
            meeting_point: handover.public_meeting_point,
            evidence: {
                photos: handover.evidence_photos ?? [],
                voice_declaration_path: payload.audio_url,
                voice_duration_seconds: payload.duration_seconds,
            },
        };
        const certificateHash = (0, crypto_util_js_1.computeSha256Hash)(summaryData);
        const { data: certificate, error: certErr } = await supabase_js_1.supabaseAdmin
            .from('handover_certificates')
            .insert({
            handover_id: handover.id,
            certificate_code: certificateCode,
            certificate_hash: certificateHash,
            summary_data: summaryData,
            issued_at: completedAt,
        })
            .select('*')
            .single();
        if (certErr || !certificate) {
            throw new app_errors_js_1.AppError('Traspaso completado, pero falló la emisión del acta digital', 500, 'CERTIFICATE_ISSUE_FAILED', certErr);
        }
        return {
            handover_id: handover.id,
            handover_code: handover.handover_code,
            status: 'completed',
            current_step: 5,
            escrow_released: true,
            certificate,
        };
    }
    async freezeDispute(userId, handoverId, payload) {
        const handover = await this.getAuthorizedHandover(userId, handoverId);
        this.assertNotFrozenOrCompleted(handover);
        const disputeDetails = {
            reported_by: userId,
            role: handover.buyer_id === userId ? 'buyer' : 'seller',
            reason: payload.reason,
            evidence_urls: payload.evidence_urls ?? [],
            frozen_at: new Date().toISOString(),
        };
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .update({
            status: 'disputed_frozen',
            dispute_details: disputeDetails,
        })
            .eq('id', handoverId)
            .select('id, handover_code, status, dispute_details')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudo congelar el traspaso por disputa', 500, 'DISPUTE_FREEZE_FAILED', error);
        }
        return data;
    }
}
exports.HandoversService = HandoversService;
