"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMassEmail = exports.deleteEmail = exports.createEmail = exports.listEmails = exports.saveSender = exports.getSender = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const smtp_transport_1 = __importDefault(require("nodemailer/lib/smtp-transport"));
const prisma_1 = require("../database/prisma");
// GET: Buscar dados do remetente e SMTP salvos
const getSender = (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const prisma = (0, prisma_1.getPrisma)();
        const sender = yield prisma.senderConfig.findUnique({
            where: { id: 1 },
        });
        if (!sender) {
            return res.json(null);
        }
        return res.json(Object.assign(Object.assign({}, sender), { smtpPass: '********' }));
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro ao buscar dados do remetente.' });
    }
});
exports.getSender = getSender;
// POST: Cadastrar ou atualizar nome + informações do Nodemailer/SMTP
const saveSender = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const prisma = (0, prisma_1.getPrisma)();
        const { senderName, fromEmail, smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, } = req.body;
        if (!senderName || !fromEmail || !smtpHost || !smtpUser) {
            return res.status(400).json({
                message: 'Preencha nome, e-mail de envio, host SMTP e usuário SMTP.',
            });
        }
        const current = yield prisma.senderConfig.findUnique({ where: { id: 1 } });
        const finalPass = smtpPass === '********' && current ? current.smtpPass : smtpPass;
        if (!finalPass) {
            return res.status(400).json({ message: 'Informe a senha SMTP / App Password.' });
        }
        const portNumber = Number(smtpPort) || 587;
        const isSecure = Boolean(smtpSecure);
        const saved = yield prisma.senderConfig.upsert({
            where: { id: 1 },
            update: {
                senderName: String(senderName).trim(),
                fromEmail: String(fromEmail).trim(),
                smtpHost: String(smtpHost).trim(),
                smtpPort: portNumber,
                smtpSecure: isSecure,
                smtpUser: String(smtpUser).trim(),
                smtpPass: finalPass,
            },
            create: {
                id: 1,
                senderName: String(senderName).trim(),
                fromEmail: String(fromEmail).trim(),
                smtpHost: String(smtpHost).trim(),
                smtpPort: portNumber,
                smtpSecure: isSecure,
                smtpUser: String(smtpUser).trim(),
                smtpPass: finalPass,
            },
        });
        return res.status(200).json({
            message: 'Dados do remetente e SMTP salvos com sucesso!',
            sender: Object.assign(Object.assign({}, saved), { smtpPass: '********' }),
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro ao salvar configuração do remetente.' });
    }
});
exports.saveSender = saveSender;
// GET: Listar e-mails cadastrados
const listEmails = (_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const prisma = (0, prisma_1.getPrisma)();
        const recipients = yield prisma.recipient.findMany({
            orderBy: { id: 'desc' },
        });
        return res.status(200).json(recipients);
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro ao listar e-mails cadastrados.' });
    }
});
exports.listEmails = listEmails;
// POST: Adicionar novo destinatário
const createEmail = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const prisma = (0, prisma_1.getPrisma)();
        const { nome, email } = req.body;
        if (!email || !String(email).includes('@')) {
            return res.status(400).json({ message: 'Informe um e-mail válido.' });
        }
        const created = yield prisma.recipient.create({
            data: {
                nome: nome ? String(nome).trim() : '',
                email: String(email).trim().toLowerCase(),
                status: 'pending',
            },
        });
        return res.status(201).json(created);
    }
    catch (error) {
        if ((error === null || error === void 0 ? void 0 : error.code) === 'P2002') {
            return res.status(409).json({ message: 'Este e-mail já está cadastrado.' });
        }
        console.error(error);
        return res.status(500).json({ message: 'Erro ao cadastrar e-mail.' });
    }
});
exports.createEmail = createEmail;
// DELETE: Remover destinatário pelo ID
const deleteEmail = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const prisma = (0, prisma_1.getPrisma)();
        const id = Number(req.params.id);
        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'ID inválido.' });
        }
        yield prisma.recipient.delete({ where: { id } });
        return res.status(200).json({ message: 'Destinatário removido com sucesso.' });
    }
    catch (error) {
        if ((error === null || error === void 0 ? void 0 : error.code) === 'P2025') {
            return res.status(404).json({ message: 'Destinatário não encontrado.' });
        }
        console.error(error);
        return res.status(500).json({ message: 'Erro ao remover destinatário.' });
    }
});
exports.deleteEmail = deleteEmail;
// POST: Enviar e-mails em massa usando HTML enviado pelo frontend
const sendMassEmail = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const prisma = (0, prisma_1.getPrisma)();
        const { subject, htmlContent } = req.body;
        if (!subject || !htmlContent) {
            return res.status(400).json({
                message: 'Informe o assunto e o conteúdo HTML (digitado ou carregado de arquivo).',
            });
        }
        const sender = yield prisma.senderConfig.findUnique({ where: { id: 1 } });
        if (!sender) {
            return res.status(400).json({
                message: 'Cadastre primeiro seus dados de remetente e SMTP antes de enviar.',
            });
        }
        const recipients = yield prisma.recipient.findMany({
            orderBy: { id: 'asc' },
        });
        if (recipients.length === 0) {
            return res.status(404).json({ message: 'Nenhum e-mail cadastrado para envio.' });
        }
        const transporter = nodemailer_1.default.createTransport(new smtp_transport_1.default({
            host: sender.smtpHost,
            port: sender.smtpPort,
            secure: sender.smtpSecure,
            auth: {
                user: sender.smtpUser,
                pass: sender.smtpPass,
            },
        }));
        const report = [];
        for (const recipient of recipients) {
            const personalizedHtml = String(htmlContent)
                .replace(/\{\{\s*nome\s*\}\}/gi, recipient.nome || 'Cliente')
                .replace(/\{\{\s*email\s*\}\}/gi, recipient.email);
            try {
                yield transporter.sendMail({
                    from: `"${sender.senderName}" <${sender.fromEmail}>`,
                    to: recipient.email,
                    subject: String(subject),
                    html: personalizedHtml,
                });
                yield prisma.recipient.update({
                    where: { id: recipient.id },
                    data: { status: 'sent', lastError: null },
                });
                report.push({ id: recipient.id, email: recipient.email, status: 'sent' });
            }
            catch (err) {
                const errorMsg = (err === null || err === void 0 ? void 0 : err.message) || 'Falha ao enviar e-mail';
                yield prisma.recipient.update({
                    where: { id: recipient.id },
                    data: { status: 'error', lastError: errorMsg },
                });
                report.push({
                    id: recipient.id,
                    email: recipient.email,
                    status: 'error',
                    error: errorMsg,
                });
            }
        }
        return res.status(200).json({
            message: 'Processamento de envio concluído.',
            report,
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro inesperado ao enviar e-mails.' });
    }
});
exports.sendMassEmail = sendMassEmail;
