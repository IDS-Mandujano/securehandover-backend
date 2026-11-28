"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offersRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const offers_service_js_1 = require("./offers.service.js");
const offers_schema_js_1 = require("./offers.schema.js");
const router = (0, express_1.Router)();
const offersService = new offers_service_js_1.OffersService();
router.use(auth_middleware_js_1.requireAuth);
router.post('/', (0, validate_middleware_js_1.validate)({ body: offers_schema_js_1.createOfferSchema }), async (req, res, next) => {
    try {
        const offer = await offersService.createOffer(req.user.id, req.body);
        res.status(201).json({ success: true, data: offer });
    }
    catch (err) {
        next(err);
    }
});
router.get('/:id', (0, validate_middleware_js_1.validate)({ params: offers_schema_js_1.offerIdParamSchema }), async (req, res, next) => {
    try {
        const offer = await offersService.getOfferById(req.user.id, req.params.id);
        res.json({ success: true, data: offer });
    }
    catch (err) {
        next(err);
    }
});
router.patch('/:id/accept', (0, validate_middleware_js_1.validate)({ params: offers_schema_js_1.offerIdParamSchema }), async (req, res, next) => {
    try {
        const result = await offersService.acceptOffer(req.user.id, req.params.id);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
router.patch('/:id/reject', (0, validate_middleware_js_1.validate)({ params: offers_schema_js_1.offerIdParamSchema }), async (req, res, next) => {
    try {
        const result = await offersService.rejectOffer(req.user.id, req.params.id);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
exports.offersRouter = router;
