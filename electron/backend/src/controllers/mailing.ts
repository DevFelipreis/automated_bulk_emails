import { Request, Response } from 'express';
import nodemailer from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';
import { getPrisma } from '../database/prisma';

// GET: Buscar dados do remetente e SMTP salvos
export const getSender = async (_req: Request, res: Response) => {
    try {
        const prisma = getPrisma();
        const sender = await prisma.senderConfig.findUnique({
            where: { id: 1 },
        });

        if (!sender) {
            return res.json(null);
        }

        return res.json({
            ...sender,
            smtpPass: '********', // evita expor a senha pura no GET
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro ao buscar dados do remetente.' });
    }
};

// POST: Cadastrar ou atualizar nome + informações do Nodemailer/SMTP
export const saveSender = async (req: Request, res: Response) => {
    try {
        const prisma = getPrisma();
        const {
            senderName,
            fromEmail,
            smtpHost,
            smtpPort,
            smtpSecure,
            smtpUser,
            smtpPass,
        } = req.body;

        if (!senderName || !fromEmail || !smtpHost || !smtpUser) {
            return res.status(400).json({
                message: 'Preencha nome, e-mail de envio, host SMTP e usuário SMTP.',
            });
        }

        const current = await prisma.senderConfig.findUnique({ where: { id: 1 } });
        const finalPass =
            smtpPass === '********' && current ? current.smtpPass : smtpPass;

        if (!finalPass) {
            return res.status(400).json({ message: 'Informe a senha SMTP / App Password.' });
        }

        const portNumber = Number(smtpPort) || 587;
        const isSecure = Boolean(smtpSecure);

        const saved = await prisma.senderConfig.upsert({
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
            sender: { ...saved, smtpPass: '********' },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro ao salvar configuração do remetente.' });
    }
};

// GET: Listar e-mails cadastrados
export const listEmails = async (_req: Request, res: Response) => {
    try {
        const prisma = getPrisma();
        const recipients = await prisma.recipient.findMany({
            orderBy: { id: 'desc' },
        });

        return res.status(200).json(recipients);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro ao listar e-mails cadastrados.' });
    }
};

// POST: Adicionar novo destinatário
export const createEmail = async (req: Request, res: Response) => {
    try {
        const prisma = getPrisma();
        const { nome, email } = req.body;

        if (!email || !String(email).includes('@')) {
            return res.status(400).json({ message: 'Informe um e-mail válido.' });
        }

        const created = await prisma.recipient.create({
            data: {
                nome: nome ? String(nome).trim() : '',
                email: String(email).trim().toLowerCase(),
                status: 'pending',
            },
        });

        return res.status(201).json(created);
    } catch (error: any) {
        if (error?.code === 'P2002') {
            return res.status(409).json({ message: 'Este e-mail já está cadastrado.' });
        }
        console.error(error);
        return res.status(500).json({ message: 'Erro ao cadastrar e-mail.' });
    }
};

// DELETE: Remover destinatário pelo ID
export const deleteEmail = async (req: Request, res: Response) => {
    try {
        const prisma = getPrisma();
        const id = Number(req.params.id);

        if (Number.isNaN(id)) {
            return res.status(400).json({ message: 'ID inválido.' });
        }

        await prisma.recipient.delete({ where: { id } });
        return res.status(200).json({ message: 'Destinatário removido com sucesso.' });
    } catch (error: any) {
        if (error?.code === 'P2025') {
            return res.status(404).json({ message: 'Destinatário não encontrado.' });
        }
        console.error(error);
        return res.status(500).json({ message: 'Erro ao remover destinatário.' });
    }
};

// POST: Enviar e-mails em massa usando HTML enviado pelo frontend
export const sendMassEmail = async (req: Request, res: Response) => {
    try {
        const prisma = getPrisma();
        const { subject, htmlContent } = req.body;

        if (!subject || !htmlContent) {
            return res.status(400).json({
                message: 'Informe o assunto e o conteúdo HTML (digitado ou carregado de arquivo).',
            });
        }

        const sender = await prisma.senderConfig.findUnique({ where: { id: 1 } });
        if (!sender) {
            return res.status(400).json({
                message: 'Cadastre primeiro seus dados de remetente e SMTP antes de enviar.',
            });
        }

        const recipients = await prisma.recipient.findMany({
            orderBy: { id: 'asc' },
        });

        if (recipients.length === 0) {
            return res.status(404).json({ message: 'Nenhum e-mail cadastrado para envio.' });
        }

        const transporter = nodemailer.createTransport(
            new SMTPTransport({
                host: sender.smtpHost,
                port: sender.smtpPort,
                secure: sender.smtpSecure,
                auth: {
                    user: sender.smtpUser,
                    pass: sender.smtpPass,
                },
            })
        );

        const report: { id: number; email: string; status: 'sent' | 'error'; error?: string }[] = [];

        for (const recipient of recipients) {
            const personalizedHtml = String(htmlContent)
                .replace(/\{\{\s*nome\s*\}\}/gi, recipient.nome || 'Cliente')
                .replace(/\{\{\s*email\s*\}\}/gi, recipient.email);

            try {
                await transporter.sendMail({
                    from: `"${sender.senderName}" <${sender.fromEmail}>`,
                    to: recipient.email,
                    subject: String(subject),
                    html: personalizedHtml,
                });

                await prisma.recipient.update({
                    where: { id: recipient.id },
                    data: { status: 'sent', lastError: null },
                });

                report.push({ id: recipient.id, email: recipient.email, status: 'sent' });
            } catch (err: any) {
                const errorMsg = err?.message || 'Falha ao enviar e-mail';

                await prisma.recipient.update({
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
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Erro inesperado ao enviar e-mails.' });
    }
};