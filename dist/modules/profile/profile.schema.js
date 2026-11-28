"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentMethodIdParamSchema = exports.createPaymentMethodSchema = exports.updatePreferencesSchema = exports.updateProfileSchema = void 0;
const zod_1 = require("zod");
exports.updateProfileSchema = zod_1.z.object({
    visible_name: zod_1.z.string().min(2).max(60).optional(),
    full_name: zod_1.z.string().min(3).max(120).optional(),
    phone: zod_1.z.string().min(8).max(20).optional(),
    location_zone: zod_1.z.string().min(3).max(100).optional(),
    avatar_url: zod_1.z.string().url().optional(),
});
exports.updatePreferencesSchema = zod_1.z.object({
    notifications_enabled: zod_1.z.boolean(),
    public_location_approx: zod_1.z.boolean().optional(),
});
exports.createPaymentMethodSchema = zod_1.z.object({
    token: zod_1.z.string().min(4),
    last_four: zod_1.z.string().regex(/^\d{4}$/, 'Debe contener exactamente 4 dígitos'),
    brand: zod_1.z.string().min(2).max(30),
    type: zod_1.z.enum(['DEBITO', 'CREDITO']).default('DEBITO'),
    holder_name: zod_1.z.string().min(2).max(100).optional(),
    is_default: zod_1.z.boolean().default(true),
});
exports.paymentMethodIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
});
