"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createReviewSchema = exports.reviewHandoverParamSchema = void 0;
const zod_1 = require("zod");
exports.reviewHandoverParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
});
exports.createReviewSchema = zod_1.z.object({
    rating: zod_1.z.number().int().min(1).max(5),
    comment: zod_1.z.string().max(600).optional(),
});
