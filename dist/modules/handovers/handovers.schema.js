"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.freezeDisputeSchema = exports.step4VoiceSchema = exports.step3EvidenceSchema = exports.step2InspectionSchema = exports.step1GpsSchema = exports.evidenceUploadUrlsSchema = exports.listHandoversQuerySchema = exports.handoverIdParamSchema = void 0;
const zod_1 = require("zod");
exports.handoverIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
});
exports.listHandoversQuerySchema = zod_1.z.object({
    status: zod_1.z.enum(['active', 'verifying_gps', 'inspecting', 'signing', 'completed', 'disputed_frozen']).optional(),
});
exports.evidenceUploadUrlsSchema = zod_1.z.object({
    file_type: zod_1.z.enum(['photo', 'audio']),
    file_ext: zod_1.z.enum(['jpg', 'jpeg', 'png', 'webp', 'm4a', 'wav', 'mp4']),
});
exports.step1GpsSchema = zod_1.z.object({
    latitude: zod_1.z.number().min(-90).max(90),
    longitude: zod_1.z.number().min(-180).max(180),
});
exports.step2InspectionSchema = zod_1.z.object({
    checklist_passed: zod_1.z.boolean(),
});
exports.step3EvidenceSchema = zod_1.z.object({
    photo_urls: zod_1.z.array(zod_1.z.string().min(5)).min(1).max(10),
});
exports.step4VoiceSchema = zod_1.z.object({
    audio_url: zod_1.z.string().min(5),
    duration_seconds: zod_1.z.number().positive().max(120),
});
exports.freezeDisputeSchema = zod_1.z.object({
    reason: zod_1.z.string().min(10).max(1000),
    evidence_urls: zod_1.z.array(zod_1.z.string().min(5)).max(10).optional(),
});
