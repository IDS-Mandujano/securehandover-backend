"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handoversRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const handovers_service_js_1 = require("./handovers.service.js");
const handovers_schema_js_1 = require("./handovers.schema.js");
const router = (0, express_1.Router)();
const handoversService = new handovers_service_js_1.HandoversService();
router.use(auth_middleware_js_1.requireAuth);
router.get('/', (0, validate_middleware_js_1.validate)({ query: handovers_schema_js_1.listHandoversQuerySchema }), async (req, res, next) => {
    try {
        const list = await handoversService.listUserHandovers(req.user.id, req.query.status);
        res.json({ success: true, data: list });
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema }), async (req, res, next) => {
    try {
        const handover = await handoversService.getById(req.user.id, req.params.id);
        res.json({ success: true, data: handover });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/upload-urls', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema, body: handovers_schema_js_1.evidenceUploadUrlsSchema }), async (req, res, next) => {
    try {
        const result = await handoversService.createEvidenceUploadUrl(req.user.id, req.params.id, req.body.file_type, req.body.file_ext);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/step-1-gps', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema, body: handovers_schema_js_1.step1GpsSchema }), async (req, res, next) => {
    try {
        const result = await handoversService.step1VerifyGps(req.user.id, req.params.id, req.body);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/step-2-inspection', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema, body: handovers_schema_js_1.step2InspectionSchema }), async (req, res, next) => {
    try {
        const result = await handoversService.step2ConfirmInspection(req.user.id, req.params.id, req.body.checklist_passed);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/step-3-evidence', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema, body: handovers_schema_js_1.step3EvidenceSchema }), async (req, res, next) => {
    try {
        const result = await handoversService.step3RegisterEvidence(req.user.id, req.params.id, req.body.photo_urls);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/step-4-voice-signature', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema, body: handovers_schema_js_1.step4VoiceSchema }), async (req, res, next) => {
    try {
        const result = await handoversService.step4VoiceSignatureAndComplete(req.user.id, req.params.id, req.body);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
router.post('/:id/freeze-dispute', (0, validate_middleware_js_1.validate)({ params: handovers_schema_js_1.handoverIdParamSchema, body: handovers_schema_js_1.freezeDisputeSchema }), async (req, res, next) => {
    try {
        const result = await handoversService.freezeDispute(req.user.id, req.params.id, req.body);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
exports.handoversRouter = router;
