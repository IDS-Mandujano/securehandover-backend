"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.identityRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const identity_service_js_1 = require("./identity.service.js");
const identity_schema_js_1 = require("./identity.schema.js");
const router = (0, express_1.Router)();
const identityService = new identity_service_js_1.IdentityService();
router.use(auth_middleware_js_1.requireAuth);
router.get('/status', async (req, res, next) => {
    try {
        const status = await identityService.getStatus(req.user.id);
        res.json({ success: true, data: status });
    }
    catch (err) {
        next(err);
    }
});
router.post('/upload-urls', (0, validate_middleware_js_1.validate)({ body: identity_schema_js_1.uploadUrlsSchema }), async (req, res, next) => {
    try {
        const urls = await identityService.createUploadUrls(req.user.id, req.body.file_ext);
        res.json({ success: true, data: urls });
    }
    catch (err) {
        next(err);
    }
});
router.post('/submit', (0, validate_middleware_js_1.validate)({ body: identity_schema_js_1.submitIdentitySchema }), async (req, res, next) => {
    try {
        const verification = await identityService.submitVerification(req.user.id, req.body);
        res.status(201).json({ success: true, data: verification });
    }
    catch (err) {
        next(err);
    }
});
exports.identityRouter = router;
