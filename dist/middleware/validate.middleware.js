"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
const app_errors_1 = require("../shared/errors/app-errors");
function validate(schemas) {
    return (req, _res, next) => {
        try {
            if (schemas.params) {
                req.params = schemas.params.parse(req.params);
            }
            if (schemas.query) {
                req.query = schemas.query.parse(req.query);
            }
            if (schemas.body) {
                req.body = schemas.body.parse(req.body);
            }
            next();
        }
        catch (err) {
            next(new app_errors_1.AppError('Error de validación en la petición', 422, 'VALIDATION_ERROR', err.errors ?? err));
        }
    };
}
