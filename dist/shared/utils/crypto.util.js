"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateHandoverCode = generateHandoverCode;
exports.generateCertificateCode = generateCertificateCode;
exports.computeSha256Hash = computeSha256Hash;
const node_crypto_1 = require("node:crypto");
function generateHandoverCode() {
    const num = (0, node_crypto_1.randomInt)(10000, 99999);
    return `SH-${num}`;
}
function generateCertificateCode() {
    const year = new Date().getFullYear();
    const num = (0, node_crypto_1.randomInt)(100000, 999999);
    return `CERT-${year}-${num}`;
}
function computeSha256Hash(payload) {
    const canonical = JSON.stringify(payload);
    return (0, node_crypto_1.createHash)('sha256').update(canonical).digest('hex');
}
