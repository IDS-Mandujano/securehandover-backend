"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.answerQuestionSchema = exports.createQuestionSchema = exports.createListingUploadUrlsSchema = exports.updateListingSchema = exports.createListingSchema = exports.questionIdParamSchema = exports.listingIdParamSchema = exports.myListingsQuerySchema = exports.listListingsQuerySchema = void 0;
const zod_1 = require("zod");
exports.listListingsQuerySchema = zod_1.z.object({
    category: zod_1.z.string().min(1).optional(),
    search: zod_1.z.string().min(1).optional(),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(20),
    offset: zod_1.z.coerce.number().int().min(0).default(0),
});
exports.myListingsQuerySchema = zod_1.z.object({
    status: zod_1.z.enum(['draft', 'active', 'in_handover', 'sold', 'archived']).optional(),
});
exports.listingIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
});
exports.questionIdParamSchema = zod_1.z.object({
    questionId: zod_1.z.string().uuid(),
});
exports.createListingSchema = zod_1.z.object({
    title: zod_1.z.string().min(3).max(120),
    category: zod_1.z.string().min(2).max(50),
    condition: zod_1.z.string().min(2).max(40),
    description: zod_1.z.string().min(10).max(2000),
    price_mxn: zod_1.z.coerce.number().positive(),
    location_zone: zod_1.z.string().min(3).max(100).default('Roma Norte, CDMX'),
    status: zod_1.z.enum(['draft', 'active']).default('draft'),
    image_urls: zod_1.z.array(zod_1.z.string().url()).max(8).optional(),
});
exports.updateListingSchema = zod_1.z.object({
    title: zod_1.z.string().min(3).max(120).optional(),
    category: zod_1.z.string().min(2).max(50).optional(),
    condition: zod_1.z.string().min(2).max(40).optional(),
    description: zod_1.z.string().min(10).max(2000).optional(),
    price_mxn: zod_1.z.coerce.number().positive().optional(),
    location_zone: zod_1.z.string().min(3).max(100).optional(),
    status: zod_1.z.enum(['draft', 'active', 'archived']).optional(),
    image_urls: zod_1.z.array(zod_1.z.string().url()).max(8).optional(),
});
exports.createListingUploadUrlsSchema = zod_1.z.object({
    count: zod_1.z.coerce.number().int().min(1).max(8).default(1),
    file_ext: zod_1.z.enum(['jpg', 'jpeg', 'png', 'webp']).default('jpg'),
});
exports.createQuestionSchema = zod_1.z.object({
    question: zod_1.z.string().min(5).max(500),
});
exports.answerQuestionSchema = zod_1.z.object({
    answer: zod_1.z.string().min(2).max(1000),
});
