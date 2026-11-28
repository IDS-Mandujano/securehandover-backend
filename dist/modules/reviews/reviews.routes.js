"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewsRouter = void 0;
const express_1 = require("express");
const auth_middleware_js_1 = require("../../middleware/auth.middleware.js");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const reviews_service_js_1 = require("./reviews.service.js");
const reviews_schema_js_1 = require("./reviews.schema.js");
const router = (0, express_1.Router)();
const reviewsService = new reviews_service_js_1.ReviewsService();
router.post('/:id/review', auth_middleware_js_1.requireAuth, (0, validate_middleware_js_1.validate)({ params: reviews_schema_js_1.reviewHandoverParamSchema, body: reviews_schema_js_1.createReviewSchema }), async (req, res, next) => {
    try {
        const review = await reviewsService.createReview(req.user.id, req.params.id, req.body);
        res.status(201).json({ success: true, data: review });
    }
    catch (err) {
        next(err);
    }
});
exports.reviewsRouter = router;
