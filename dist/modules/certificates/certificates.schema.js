"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handoverIdCertificateParamSchema = void 0;
const zod_1 = require("zod");
exports.handoverIdCertificateParamSchema = zod_1.z.object({
    handoverId: zod_1.z.string().uuid(),
});
