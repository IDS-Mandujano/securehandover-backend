"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.helpRouter = void 0;
const express_1 = require("express");
const validate_middleware_js_1 = require("../../middleware/validate.middleware.js");
const help_service_js_1 = require("./help.service.js");
const help_schema_js_1 = require("./help.schema.js");
const router = (0, express_1.Router)();
const helpService = new help_service_js_1.HelpService();
router.get('/faqs', (0, validate_middleware_js_1.validate)({ query: help_schema_js_1.faqsQuerySchema }), (req, res) => {
    const faqs = helpService.getFaqs(req.query.category);
    res.json({ success: true, data: faqs });
});
exports.helpRouter = router;
