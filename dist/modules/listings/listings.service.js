"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ListingsService = void 0;
const node_crypto_1 = require("node:crypto");
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
const BUCKET = "listing-photos";
class ListingsService {
    async listActive(filters) {
        let query = supabase_js_1.supabaseAdmin
            .from("listings")
            .select(`
        id,
        title,
        category,
        condition,
        price_mxn,
        location_zone,
        status,
        created_at,
        seller:profiles!listings_seller_id_fkey (
          id,
          visible_name,
          avatar_url,
          is_identity_verified,
          reputation_rating
        ),
        images:listing_images (
          id,
          image_url,
          order_index
        )
      `)
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .range(filters.offset, filters.offset + filters.limit - 1);
        if (filters.category) {
            query = query.ilike("category", filters.category);
        }
        if (filters.search) {
            query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
        }
        const { data, error } = await query;
        if (error) {
            throw new app_errors_js_1.AppError("Error al consultar publicaciones", 500, "LISTINGS_FETCH_ERROR", error);
        }
        return (data ?? []).map((item) => ({
            ...item,
            images: (item.images ?? []).sort((a, b) => a.order_index - b.order_index),
        }));
    }
    async getById(listingId) {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from("listings")
            .select(`
        *,
        seller:profiles!listings_seller_id_fkey (
          id,
          visible_name,
          avatar_url,
          is_identity_verified,
          reputation_rating,
          certified_handovers_count,
          location_zone
        ),
        images:listing_images (
          id,
          image_url,
          order_index
        ),
        questions:listing_questions (
          id,
          question,
          answer,
          answered_at,
          created_at,
          asker:profiles!listing_questions_user_id_fkey (
            id,
            visible_name
          )
        )
      `)
            .eq("id", listingId)
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError("Publicación no encontrada", 404, "LISTING_NOT_FOUND");
        }
        return {
            ...data,
            images: (data.images ?? []).sort((a, b) => a.order_index - b.order_index),
            questions: (data.questions ?? []).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
        };
    }
    async listBySeller(sellerId, status) {
        let query = supabase_js_1.supabaseAdmin
            .from("listings")
            .select(`
        *,
        images:listing_images (
          id,
          image_url,
          order_index
        )
      `)
            .eq("seller_id", sellerId)
            .order("updated_at", { ascending: false });
        if (status) {
            query = query.eq("status", status);
        }
        const { data, error } = await query;
        if (error) {
            throw new app_errors_js_1.AppError("Error al obtener tus publicaciones", 500, "MY_LISTINGS_FETCH_ERROR", error);
        }
        return (data ?? []).map((item) => ({
            ...item,
            images: (item.images ?? []).sort((a, b) => a.order_index - b.order_index),
        }));
    }
    async createPhotoUploadUrls(sellerId, count, ext) {
        const uploads = await Promise.all(Array.from({ length: count }).map(async () => {
            const path = `${sellerId}/${(0, node_crypto_1.randomUUID)()}.${ext}`;
            const { data, error } = await supabase_js_1.supabaseAdmin.storage
                .from(BUCKET)
                .createSignedUploadUrl(path);
            if (error || !data) {
                throw new app_errors_js_1.AppError("Error al generar URL de subida para foto", 500, "STORAGE_SIGNED_URL_ERROR");
            }
            const { data: publicData } = supabase_js_1.supabaseAdmin.storage
                .from(BUCKET)
                .getPublicUrl(path);
            return {
                path,
                signed_url: data.signedUrl,
                token: data.token,
                public_url: publicData.publicUrl,
            };
        }));
        return { bucket: BUCKET, uploads };
    }
    async create(sellerId, payload) {
        const { image_urls, ...listingFields } = payload;
        const { data: listing, error } = await supabase_js_1.supabaseAdmin
            .from("listings")
            .insert({
            seller_id: sellerId,
            ...listingFields,
        })
            .select("*")
            .single();
        if (error || !listing) {
            throw new app_errors_js_1.AppError("No se pudo crear la publicación", 400, "LISTING_CREATE_FAILED", error);
        }
        if (image_urls && image_urls.length > 0) {
            const imageRows = image_urls.map((url, idx) => ({
                listing_id: listing.id,
                image_url: url,
                order_index: idx,
            }));
            const { error: imgError } = await supabase_js_1.supabaseAdmin
                .from("listing_images")
                .insert(imageRows);
            if (imgError) {
                throw new app_errors_js_1.AppError("Publicación creada, pero falló el guardado de fotos", 500, "LISTING_IMAGES_ERROR", imgError);
            }
        }
        return this.getById(listing.id);
    }
    async update(sellerId, listingId, payload) {
        const { data: existing, error: fetchError } = await supabase_js_1.supabaseAdmin
            .from("listings")
            .select("id, seller_id, status")
            .eq("id", listingId)
            .single();
        if (fetchError || !existing) {
            throw new app_errors_js_1.AppError("Publicación no encontrada", 404, "LISTING_NOT_FOUND");
        }
        if (existing.seller_id !== sellerId) {
            throw new app_errors_js_1.AppError("No tienes permiso para modificar esta publicación", 403, "FORBIDDEN");
        }
        if (existing.status === "in_handover" || existing.status === "sold") {
            throw new app_errors_js_1.AppError("No se puede editar un artículo en proceso de traspaso o vendido", 409, "LISTING_LOCKED");
        }
        const { image_urls, ...updates } = payload;
        if (Object.keys(updates).length > 0) {
            const { error: updateError } = await supabase_js_1.supabaseAdmin
                .from("listings")
                .update({ ...updates, updated_at: new Date().toISOString() })
                .eq("id", listingId);
            if (updateError) {
                throw new app_errors_js_1.AppError("Error al actualizar la publicación", 400, "LISTING_UPDATE_FAILED", updateError);
            }
        }
        if (image_urls) {
            await supabase_js_1.supabaseAdmin
                .from("listing_images")
                .delete()
                .eq("listing_id", listingId);
            if (image_urls.length > 0) {
                const imageRows = image_urls.map((url, idx) => ({
                    listing_id: listingId,
                    image_url: url,
                    order_index: idx,
                }));
                await supabase_js_1.supabaseAdmin.from("listing_images").insert(imageRows);
            }
        }
        return this.getById(listingId);
    }
    async delete(sellerId, listingId) {
        const { data: existing } = await supabase_js_1.supabaseAdmin
            .from("listings")
            .select("id, seller_id, status")
            .eq("id", listingId)
            .single();
        if (!existing) {
            throw new app_errors_js_1.AppError("Publicación no encontrada", 404, "LISTING_NOT_FOUND");
        }
        if (existing.seller_id !== sellerId) {
            throw new app_errors_js_1.AppError("No tienes permiso para eliminar esta publicación", 403, "FORBIDDEN");
        }
        if (!["draft", "archived"].includes(existing.status)) {
            throw new app_errors_js_1.AppError("Solo se pueden eliminar anuncios en estado borrador (draft) o archivado (archived)", 409, "LISTING_DELETE_NOT_ALLOWED");
        }
        const { error } = await supabase_js_1.supabaseAdmin
            .from("listings")
            .delete()
            .eq("id", listingId);
        if (error) {
            throw new app_errors_js_1.AppError("No se pudo eliminar la publicación", 400, "LISTING_DELETE_FAILED", error);
        }
    }
    async askQuestion(userId, listingId, question) {
        const { data: listing } = await supabase_js_1.supabaseAdmin
            .from("listings")
            .select("id, seller_id, status")
            .eq("id", listingId)
            .single();
        if (!listing || listing.status !== "active") {
            throw new app_errors_js_1.AppError("Publicación no disponible para preguntas", 404, "LISTING_UNAVAILABLE");
        }
        if (listing.seller_id === userId) {
            throw new app_errors_js_1.AppError("No puedes hacer preguntas en tu propia publicación", 400, "SELF_QUESTION_NOT_ALLOWED");
        }
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from("listing_questions")
            .insert({
            listing_id: listingId,
            user_id: userId,
            question,
        })
            .select("*")
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError("No se pudo publicar la pregunta", 400, "QUESTION_CREATE_FAILED", error);
        }
        return data;
    }
    async answerQuestion(sellerId, questionId, answer) {
        const { data: questionRow, error: fetchError } = await supabase_js_1.supabaseAdmin
            .from("listing_questions")
            .select("id, listing_id, answer, listings!inner(seller_id)")
            .eq("id", questionId)
            .single();
        if (fetchError || !questionRow) {
            throw new app_errors_js_1.AppError("Pregunta no encontrada", 404, "QUESTION_NOT_FOUND");
        }
        const listingInfo = Array.isArray(questionRow.listings)
            ? questionRow.listings[0]
            : questionRow.listings;
        if (listingInfo?.seller_id !== sellerId) {
            throw new app_errors_js_1.AppError("Solo el vendedor del anuncio puede responder esta pregunta", 403, "FORBIDDEN");
        }
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from("listing_questions")
            .update({
            answer,
            answered_at: new Date().toISOString(),
        })
            .eq("id", questionId)
            .select("*")
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError("No se pudo guardar la respuesta", 400, "QUESTION_ANSWER_FAILED", error);
        }
        return data;
    }
}
exports.ListingsService = ListingsService;
