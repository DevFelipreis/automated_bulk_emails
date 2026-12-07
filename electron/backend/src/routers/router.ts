import express from 'express';
import {
    getSender,
    saveSender,
    listEmails,
    createEmail,
    deleteEmail,
    sendMassEmail,
} from '../controllers/mailing';

const router = express.Router();

// Cadastro do usuário / remetente + SMTP (Nodemailer)
router.get('/sender', getSender);
router.post('/sender', saveSender);

// Destinatários (listar e adicionar)
router.get('/emails', listEmails);
router.post('/create-email', createEmail);
router.delete('/emails/:id', deleteEmail);

// Disparo de e-mails com HTML
router.post('/send-emails', sendMassEmail);

export default router;