"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listingsRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const listings_service_js_1 = require("./listings.service.js");
const listings_schema_js_1 = require("./listings.schema.js");
const router = (0, express_1.Router)();
const listingsService = new listings_service_js_1.ListingsService();
// Rutas públicas de consulta
router.get('/', (0, validate_middleware_js_1.validate)({ query: listings_schema_js_1.listListingsQuerySchema }), async (req, res, next) => {
    try {
        const items = await listingsService.listActive(req.query);
        res.json({ success: true, data: items });
    }
    catch (err) {
        next(err);
    }
});
// Rutas privadas del usuario (SIEMPRE antes de /:id)
router.get('/my-listings', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ query: listings_schema_js_1.myListingsQuerySchema }), async (req, res, next) => {
    try {
        const items = await listingsService.listBySeller(req.user.id, req.query.status);
        res.json({ success: true, data: items });
    }
    catch (err) {
        next(err);
    }
});
router.post('/upload-urls', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ body: listings_schema_js_1.createListingUploadUrlsSchema }), async (req, res, next) => {
    try {
        const result = await listingsService.createPhotoUploadUrls(req.user.id, req.body.count, req.body.file_ext);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
// Detalle público por ID
router.get('/:id', (0, validate_middleware_js_1.validate)({ params: listings_schema_js_1.listingIdParamSchema }), async (req, res, next) => {
    try {
        const item = await listingsService.getById(req.params.id);
        res.json({ success: true, data: item });
    }
    catch (err) {
        next(err);
    }
});
// CRUD autenticado
router.post('/', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ body: listings_schema_js_1.createListingSchema }), async (req, res, next) => {
    try {
        const created = await listingsService.create(req.user.id, req.body);
        res.status(201).json({ success: true, data: created });
    }
    catch (err) {
        next(err);
    }
});
router.patch('/:id', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ params: listings_schema_js_1.listingIdParamSchema, body: listings_schema_js_1.updateListingSchema }), async (req, res, next) => {
    try {
        const updated = await listingsService.update(req.user.id, req.params.id, req.body);
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
});
router.delete('/:id', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ params: listings_schema_js_1.listingIdParamSchema }), async (req, res, next) => {
    try {
        await listingsService.delete(req.user.id, req.params.id);
        res.status(204).send();
    }
    catch (err) {
        next(err);
    }
});
// Preguntas y respuestas
router.post('/:id/questions', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ params: listings_schema_js_1.listingIdParamSchema, body: listings_schema_js_1.createQuestionSchema }), async (req, res, next) => {
    try {
        const question = await listingsService.askQuestion(req.user.id, req.params.id, req.body.question);
        res.status(201).json({ success: true, data: question });
    }
    catch (err) {
        next(err);
    }
});
router.post('/questions/:questionId/answer', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ params: listings_schema_js_1.questionIdParamSchema, body: listings_schema_js_1.answerQuestionSchema }), async (req, res, next) => {
    try {
        const answered = await listingsService.answerQuestion(req.user.id, req.params.questionId, req.body.answer);
        res.json({ success: true, data: answered });
    }
    catch (err) {
        next(err);
    }
});
exports.listingsRouter = router;
