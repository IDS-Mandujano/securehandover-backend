"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profileRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const profile_service_js_1 = require("./profile.service.js");
const profile_schema_js_1 = require("./profile.schema.js");
const router = (0, express_1.Router)();
const profileService = new profile_service_js_1.ProfileService();
router.use(auth_middleware_js_1.requireAuth);
router.get('/', async (req, res, next) => {
    try {
        const profile = await profileService.getProfile(req.user.id);
        res.json({ success: true, data: profile });
    }
    catch (err) {
        next(err);
    }
});
router.patch('/', (0, validate_middleware_js_1.validate)({ body: profile_schema_js_1.updateProfileSchema }), async (req, res, next) => {
    try {
        const updated = await profileService.updateProfile(req.user.id, req.body);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
});
router.get('/preferences', async (req, res, next) => {
    try {
        const prefs = await profileService.getPreferences(req.user.id);
        res.json({ success: true, data: prefs });
    }
    catch (err) {
        next(err);
    }
});
router.put('/preferences', (0, validate_middleware_js_1.validate)({ body: profile_schema_js_1.updatePreferencesSchema }), async (req, res, next) => {
    try {
        const prefs = await profileService.updatePreferences(req.user.id, req.body);
        res.json({ success: true, data: prefs });
    }
    catch (err) {
        next(err);
    }
});
router.get('/payment-methods', async (req, res, next) => {
    try {
        const methods = await profileService.listPaymentMethods(req.user.id);
        res.json({ success: true, data: methods });
    }
    catch (err) {
        next(err);
    }
});
router.post('/payment-methods', (0, validate_middleware_js_1.validate)({ body: profile_schema_js_1.createPaymentMethodSchema }), async (req, res, next) => {
    try {
        const method = await profileService.addPaymentMethod(req.user.id, req.body);
        res.status(201).json({ success: true, data: method });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/payment-methods/:id', (0, validate_middleware_js_1.validate)({ params: profile_schema_js_1.paymentMethodIdParamSchema }), async (req, res, next) => {
    try {
        await profileService.deletePaymentMethod(req.user.id, req.params.id);
        res.status(204).send();
    }
    catch (err) {
        next(err);
    }
});
exports.profileRouter = router;
