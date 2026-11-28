"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OffersService = void 0;
const env_js_1 = require("../../config/env.js");
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
const crypto_util_js_1 = require("../../shared/utils/crypto.util.js");
class OffersService {
    async createOffer(buyerId, payload) {
        const { data: listing, error: listingErr } = await supabase_js_1.supabaseAdmin
            .from('listings')
            .select('id, seller_id, title, price_mxn, status')
            .eq('id', payload.listing_id)
            .single();
        if (listingErr || !listing) {
            throw new app_errors_js_1.AppError('Publicación no encontrada', 404, 'LISTING_NOT_FOUND');
        }
        if (listing.status !== 'active') {
            throw new app_errors_js_1.AppError('Este artículo ya no está disponible para ofertas', 409, 'LISTING_NOT_ACTIVE');
        }
        if (listing.seller_id === buyerId) {
            throw new app_errors_js_1.AppError('No puedes hacer una oferta sobre tu propia publicación', 400, 'SELF_OFFER_FORBIDDEN');
        }
        const custodyFee = payload.payment_method === 'escrow'
            ? Number(((payload.offer_amount * env_js_1.env.CUSTODY_FEE_PERCENTAGE) / 100 + env_js_1.env.CERTIFIED_DELIVERY_FEE_MXN).toFixed(2))
            : Number(env_js_1.env.CERTIFIED_DELIVERY_FEE_MXN.toFixed(2));
        const totalAmount = Number((payload.offer_amount + custodyFee).toFixed(2));
        const { data: offer, error } = await supabase_js_1.supabaseAdmin
            .from('offers')
            .insert({
            listing_id: listing.id,
            buyer_id: buyerId,
            seller_id: listing.seller_id,
            offer_amount: payload.offer_amount,
            payment_method: payload.payment_method,
            custody_fee: custodyFee,
            total_amount: totalAmount,
            status: 'pending',
        })
            .select('*')
            .single();
        if (error || !offer) {
            throw new app_errors_js_1.AppError('No se pudo registrar la oferta', 400, 'OFFER_CREATE_FAILED', error);
        }
        return {
            ...offer,
            fee_breakdown: {
                offer_amount: offer.offer_amount,
                custody_percentage: payload.payment_method === 'escrow' ? env_js_1.env.CUSTODY_FEE_PERCENTAGE : 0,
                certified_delivery_fee_mxn: env_js_1.env.CERTIFIED_DELIVERY_FEE_MXN,
                custody_fee: offer.custody_fee,
                total_amount: offer.total_amount,
            },
        };
    }
    async getOfferById(userId, offerId) {
        const { data: offer, error } = await supabase_js_1.supabaseAdmin
            .from('offers')
            .select(`
        *,
        listing:listings (id, title, price_mxn, location_zone, status),
        buyer:profiles!offers_buyer_id_fkey (id, visible_name, reputation_rating, is_identity_verified),
        seller:profiles!offers_seller_id_fkey (id, visible_name, reputation_rating, is_identity_verified)
      `)
            .eq('id', offerId)
            .single();
        if (error || !offer) {
            throw new app_errors_js_1.AppError('Oferta no encontrada', 404, 'OFFER_NOT_FOUND');
        }
        if (offer.buyer_id !== userId && offer.seller_id !== userId) {
            throw new app_errors_js_1.AppError('No tienes acceso a esta oferta', 403, 'FORBIDDEN');
        }
        return offer;
    }
    async acceptOffer(sellerId, offerId) {
        const { data: offer, error: fetchErr } = await supabase_js_1.supabaseAdmin
            .from('offers')
            .select('*, listing:listings(id, status, location_zone)')
            .eq('id', offerId)
            .single();
        if (fetchErr || !offer) {
            throw new app_errors_js_1.AppError('Oferta no encontrada', 404, 'OFFER_NOT_FOUND');
        }
        if (offer.seller_id !== sellerId) {
            throw new app_errors_js_1.AppError('Solo el vendedor puede aceptar esta oferta', 403, 'FORBIDDEN');
        }
        if (offer.status !== 'pending') {
            throw new app_errors_js_1.AppError(`La oferta ya fue procesada (estado: ${offer.status})`, 409, 'OFFER_ALREADY_PROCESSED');
        }
        // 1. Marcar oferta como aceptada y rechazar otras pendientes del mismo artículo
        await supabase_js_1.supabaseAdmin
            .from('offers')
            .update({ status: 'accepted', updated_at: new Date().toISOString() })
            .eq('id', offerId);
        await supabase_js_1.supabaseAdmin
            .from('offers')
            .update({ status: 'rejected', updated_at: new Date().toISOString() })
            .eq('listing_id', offer.listing_id)
            .eq('status', 'pending')
            .neq('id', offerId);
        // 2. Bloquear el anuncio en estado in_handover
        await supabase_js_1.supabaseAdmin
            .from('listings')
            .update({ status: 'in_handover', updated_at: new Date().toISOString() })
            .eq('id', offer.listing_id);
        // 3. Crear el registro de traspaso (Handover)
        const handoverCode = (0, crypto_util_js_1.generateHandoverCode)();
        const defaultMeetingPoint = {
            name: 'Plaza Río de Janeiro (Punto Seguro)',
            lat: 19.4209,
            lng: -99.1605,
        };
        const { data: handover, error: handoverErr } = await supabase_js_1.supabaseAdmin
            .from('handovers')
            .insert({
            handover_code: handoverCode,
            listing_id: offer.listing_id,
            offer_id: offer.id,
            buyer_id: offer.buyer_id,
            seller_id: offer.seller_id,
            current_step: 1,
            status: 'active',
            public_meeting_point: defaultMeetingPoint,
        })
            .select('id, handover_code, current_step, status, public_meeting_point')
            .single();
        if (handoverErr || !handover) {
            throw new app_errors_js_1.AppError('Oferta aceptada, pero falló la creación del traspaso', 500, 'HANDOVER_INIT_FAILED', handoverErr);
        }
        return {
            offer_id: offer.id,
            handover_id: handover.id,
            handover_code: handover.handover_code,
            public_meeting_point: handover.public_meeting_point,
        };
    }
    async rejectOffer(sellerId, offerId) {
        const { data: offer } = await supabase_js_1.supabaseAdmin
            .from('offers')
            .select('id, seller_id, status')
            .eq('id', offerId)
            .single();
        if (!offer) {
            throw new app_errors_js_1.AppError('Oferta no encontrada', 404, 'OFFER_NOT_FOUND');
        }
        if (offer.seller_id !== sellerId) {
            throw new app_errors_js_1.AppError('Solo el vendedor puede rechazar esta oferta', 403, 'FORBIDDEN');
        }
        if (offer.status !== 'pending') {
            throw new app_errors_js_1.AppError('La oferta ya no está pendiente', 409, 'OFFER_ALREADY_PROCESSED');
        }
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('offers')
            .update({ status: 'rejected', updated_at: new Date().toISOString() })
            .eq('id', offerId)
            .select('*')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('Error al rechazar la oferta', 400, 'OFFER_REJECT_FAILED');
        }
        return data;
    }
}
exports.OffersService = OffersService;
