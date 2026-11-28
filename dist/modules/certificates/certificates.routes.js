"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.certificatesRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const certificates_service_js_1 = require("./certificates.service.js");
const certificates_schema_js_1 = require("./certificates.schema.js");
const router = (0, express_1.Router)();
const certificatesService = new certificates_service_js_1.CertificatesService();
router.use(auth_middleware_js_1.requireAuth);
router.get('/', async (req, res, next) => {
    try {
        const certificates = await certificatesService.listUserCertificates(req.user.id);
        res.json({ success: true, data: certificates });
    }
    catch (err) {
        next(err);
    }
});
router.get('/:handoverId', (0, validate_middleware_js_1.validate)({ params: certificates_schema_js_1.handoverIdCertificateParamSchema }), async (req, res, next) => {
    try {
        const certificate = await certificatesService.getCertificateByHandoverId(req.user.id, req.params.handoverId);
        res.json({ success: true, data: certificate });
    }
    catch (err) {
        next(err);
    }
});
exports.certificatesRouter = router;
