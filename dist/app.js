"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const error_middleware_js_1 = require("./middleware/error.middleware.js");
const profile_routes_js_1 = require("./modules/profile/profile.routes.js");
const identity_routes_js_1 = require("./modules/identity/identity.routes.js");
const listings_routes_js_1 = require("./modules/listings/listings.routes.js");
const offers_routes_js_1 = require("./modules/offers/offers.routes.js");
const handovers_routes_js_1 = require("./modules/handovers/handovers.routes.js");
const certificates_routes_js_1 = require("./modules/certificates/certificates.routes.js");
const reviews_routes_js_1 = require("./modules/reviews/reviews.routes.js");
const help_routes_js_1 = require("./modules/help/help.routes.js");
const app = (0, express_1.default)();
exports.app = app;
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)());
app.use((0, morgan_1.default)('dev'));
app.use(express_1.default.json({ limit: '2mb' }));
app.get('/health', (_req, res) => {
    res.json({
        success: true,
        service: 'securehandover-backend',
        status: 'ok',
        timestamp: new Date().toISOString(),
    });
});
app.use('/api/v1/profile', profile_routes_js_1.profileRouter);
app.use('/api/v1/identity', identity_routes_js_1.identityRouter);
app.use('/api/v1/listings', listings_routes_js_1.listingsRouter);
app.use('/api/v1/offers', offers_routes_js_1.offersRouter);
app.use('/api/v1/handovers', handovers_routes_js_1.handoversRouter);
app.use('/api/v1/handovers', reviews_routes_js_1.reviewsRouter);
app.use('/api/v1/certificates', certificates_routes_js_1.certificatesRouter);
app.use('/api/v1/help', help_routes_js_1.helpRouter);
app.use(error_middleware_js_1.errorHandler);
