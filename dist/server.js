"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_js_1 = require("./app.js");
const env_js_1 = require("./config/env.js");
app_js_1.app.listen(env_js_1.env.PORT, () => {
    console.log(`🚀 SecureHandover API corriendo en http://localhost:${env_js_1.env.PORT} [${env_js_1.env.NODE_ENV}]`);
});
