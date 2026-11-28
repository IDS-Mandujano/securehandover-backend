"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.faqsQuerySchema = void 0;
const zod_1 = require("zod");
exports.faqsQuerySchema = zod_1.z.object({
    category: zod_1.z.enum(['general', 'escrow', 'kyc', 'handover', 'disputes']).optional(),
});
