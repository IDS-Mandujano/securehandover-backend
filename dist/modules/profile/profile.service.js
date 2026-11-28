"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileService = void 0;
const supabase_js_1 = require("../../config/supabase.js");
const app_errors_js_1 = require("../../shared/errors/app-errors.js");
class ProfileService {
    async getProfile(userId) {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('Perfil no encontrado', 404, 'PROFILE_NOT_FOUND');
        }
        return data;
    }
    async updateProfile(userId, payload) {
        const updates = {
            ...payload,
            profile_completed: true,
            updated_at: new Date().toISOString(),
        };
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('profiles')
            .update(updates)
            .eq('id', userId)
            .select('*')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudo actualizar el perfil', 400, 'PROFILE_UPDATE_FAILED', error);
        }
        return data;
    }
    async getPreferences(userId) {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('user_preferences')
            .select('notifications_enabled, public_location_approx, updated_at')
            .eq('user_id', userId)
            .single();
        if (error || !data) {
            const { data: created, error: insertErr } = await supabase_js_1.supabaseAdmin
                .from('user_preferences')
                .insert({ user_id: userId })
                .select('notifications_enabled, public_location_approx, updated_at')
                .single();
            if (insertErr || !created) {
                throw new app_errors_js_1.AppError('Error al obtener preferencias', 500, 'PREFERENCES_ERROR');
            }
            return created;
        }
        return data;
    }
    async updatePreferences(userId, payload) {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('user_preferences')
            .upsert({
            user_id: userId,
            ...payload,
            updated_at: new Date().toISOString(),
        })
            .select('notifications_enabled, public_location_approx, updated_at')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('Error al actualizar preferencias', 400, 'PREFERENCES_UPDATE_FAILED', error);
        }
        return data;
    }
    async listPaymentMethods(userId) {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('payment_methods')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        if (error) {
            throw new app_errors_js_1.AppError('Error al consultar métodos de pago', 500, 'PAYMENT_METHODS_FETCH_ERROR');
        }
        return data ?? [];
    }
    async addPaymentMethod(userId, payload) {
        if (payload.is_default) {
            await supabase_js_1.supabaseAdmin
                .from('payment_methods')
                .update({ is_default: false })
                .eq('user_id', userId);
        }
        const profile = await this.getProfile(userId);
        const holderName = payload.holder_name || profile.full_name || profile.visible_name;
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from('payment_methods')
            .insert({
            user_id: userId,
            type: payload.type,
            card_brand: payload.brand.toUpperCase(),
            last_four: payload.last_four,
            holder_name: holderName,
            is_default: payload.is_default,
        })
            .select('*')
            .single();
        if (error || !data) {
            throw new app_errors_js_1.AppError('No se pudo registrar el método de pago', 400, 'PAYMENT_METHOD_CREATE_FAILED', error);
        }
        return data;
    }
    async deletePaymentMethod(userId, paymentMethodId) {
        const { error, count } = await supabase_js_1.supabaseAdmin
            .from('payment_methods')
            .delete({ count: 'exact' })
            .eq('id', paymentMethodId)
            .eq('user_id', userId);
        if (error) {
            throw new app_errors_js_1.AppError('Error al eliminar el método de pago', 400, 'PAYMENT_METHOD_DELETE_FAILED');
        }
        if (!count) {
            throw new app_errors_js_1.AppError('Método de pago no encontrado', 404, 'PAYMENT_METHOD_NOT_FOUND');
        }
    }
}
exports.ProfileService = ProfileService;
