"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const mailing_1 = require("../controllers/mailing");
const router = express_1.default.Router();
// Cadastro do usuário / remetente + SMTP (Nodemailer)
router.get('/sender', mailing_1.getSender);
router.post('/sender', mailing_1.saveSender);
// Destinatários (listar e adicionar)
router.get('/emails', mailing_1.listEmails);
router.post('/create-email', mailing_1.createEmail);
router.delete('/emails/:id', mailing_1.deleteEmail);
// Disparo de e-mails com HTML
router.post('/send-emails', mailing_1.sendMassEmail);
exports.default = router;
