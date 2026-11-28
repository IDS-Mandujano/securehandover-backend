"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitIdentitySchema = exports.uploadUrlsSchema = void 0;
const zod_1 = require("zod");
exports.uploadUrlsSchema = zod_1.z.object({
    id_type: zod_1.z.enum(['INE', 'PASAPORTE']).default('INE'),
    file_ext: zod_1.z.enum(['jpg', 'jpeg', 'png', 'webp']).default('jpg'),
});
exports.submitIdentitySchema = zod_1.z.object({
    id_type: zod_1.z.enum(['INE', 'PASAPORTE']).default('INE'),
    curp: zod_1.z
        .string()
        .regex(/^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/, 'Formato de CURP inválido')
        .optional(),
    front_path: zod_1.z.string().min(5),
    back_path: zod_1.z.string().min(5),
    selfie_path: zod_1.z.string().min(5),
});
