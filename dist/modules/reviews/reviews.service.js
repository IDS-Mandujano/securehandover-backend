"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewsService = void 0;
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
class ReviewsService {
    async createReview(reviewerId, handoverId, payload) {
        const { data: handover, error: handoverErr } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .select('id, buyer_id, seller_id, status')
            .eq('id', handoverId)
            .single();
        if (handoverErr || !handover) {
            throw new app_errors_js_1.AppError('Traspaso no encontrado', 404, 'HANDOVER_NOT_FOUND');
        }
        if (handover.buyer_id !== reviewerId && handover.seller_id !== reviewerId) {
            throw new app_errors_js_1.AppError('No participaste en este traspaso', 403, 'FORBIDDEN');
        }
        if (handover.status !== 'completed') {
            throw new app_errors_js_1.AppError('Solo puedes calificar un traspaso una vez que haya finalizado', 409, 'HANDOVER_NOT_COMPLETED');
        }
        const { data: existingReview } = await supabase_js_1.supabaseAdmin
            .from('reviews')
            .select('id')
            .eq('handover_id', handoverId)
            .eq('reviewer_id', reviewerId)
            .maybeSingle();
        if (existingReview) {
            throw new app_errors_js_1.AppError('Ya registraste una calificación para este traspaso', 409, 'REVIEW_ALREADY_EXISTS');
        }
        const isBuyer = handover.buyer_id === reviewerId;
        const reviewedId = isBuyer ? handover.seller_id : handover.buyer_id;
        const role = isBuyer ? 'Comprador' : 'Vendedor';
        const { data: review, error: insertErr } = await supabase_js_1.supabaseAdmin
            .from('reviews')
            .insert({
            handover_id: handoverId,
            reviewer_id: reviewerId,
            reviewed_id: reviewedId,
            rating: payload.rating,
            comment: payload.comment ?? null,
            role,
        })
            .select('*')
            .single();
        if (insertErr || !review) {
            throw new app_errors_js_1.AppError('No se pudo guardar la calificación', 400, 'REVIEW_CREATE_FAILED', insertErr);
        }
        // Recalcular reputación promedio del usuario calificado
        const { data: userReviews } = await supabase_js_1.supabaseAdmin
            .from('reviews')
            .select('rating')
            .eq('reviewed_id', reviewedId);
        if (userReviews && userReviews.length > 0) {
            const sum = userReviews.reduce((acc, r) => acc + Number(r.rating), 0);
            const avg = Number((sum / userReviews.length).toFixed(1));
            await supabase_js_1.supabaseAdmin
                .from('profiles')
                .update({
                reputation_rating: avg,
                updated_at: new Date().toISOString(),
            })
                .eq('id', reviewedId);
        }
        return review;
    }
}
exports.ReviewsService = ReviewsService;
