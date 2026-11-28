"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offerIdParamSchema = exports.createOfferSchema = void 0;
const zod_1 = require("zod");
exports.createOfferSchema = zod_1.z.object({
    listing_id: zod_1.z.string().uuid(),
    offer_amount: zod_1.z.coerce.number().positive(),
    payment_method: zod_1.z.enum(['escrow', 'cash']).default('escrow'),
    meeting_point: zod_1.z
        .object({
        name: zod_1.z.string().min(3).max(120),
        lat: zod_1.z.number().min(-90).max(90),
        lng: zod_1.z.number().min(-180).max(180),
    })
        .optional(),
});
exports.offerIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
});
