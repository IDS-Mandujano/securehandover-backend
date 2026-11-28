"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
const supabase_js_1 = require("../config/supabase.js");
const app_errors_js_1 = require("../shared/errors/app-errors.js");
async function requireAuth(req, _res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new app_errors_js_1.AppError('Token de autorización requerido', 401, 'UNAUTHORIZED');
        }
        const token = authHeader.slice(7).trim();
        const { data, error } = await supabase_js_1.supabaseAdmin.auth.getUser(token);
        if (error || !data.user) {
            throw new app_errors_js_1.AppError('Token inválido o expirado', 401, 'INVALID_TOKEN');
        }
        req.user = {
            id: data.user.id,
            email: data.user.email ?? '',
        };
        next();
    }
    catch (err) {
        next(err);
    }
}
