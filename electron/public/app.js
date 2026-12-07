const API_URL = 'http://127.0.0.1:3333';

const GEMINI_PROMPT = `Crie um template de e-mail em HTML e CSS inline (compatível com clientes de e-mail) bem bonito, limpo e responsivo para envio de proposta de trabalho / comunicação profissional.

Requisitos:
- Use {{nome}} onde deve entrar o nome do destinatário e {{email}} se precisar do e-mail dele.
- Mantenha o CSS simples e direto dentro do HTML (estilo inline ou <style> básico).
- Retorne apenas o código HTML completo pronto para copiar e colar.`;


const banner = document.getElementById('updateBanner');
const bannerText = document.getElementById('updateBannerText');
const downloadBtn = document.getElementById('downloadUpdateBtn');
const installBtn = document.getElementById('installUpdateBtn');
const dismissBtn = document.getElementById('dismissUpdateBtn');

dismissBtn?.addEventListener('click', () => {
    banner?.classList.add('hidden');
});

downloadBtn?.addEventListener('click', async () => {
    downloadBtn.disabled = true;
    downloadBtn.textContent = 'Baixando...';
    await window.updaterAPI?.downloadUpdate();
});

installBtn?.addEventListener('click', () => {
    window.updaterAPI?.installUpdate();
});

if (window.updaterAPI?.onUpdateStatus) {
    window.updaterAPI.onUpdateStatus((payload) => {
        if (!banner || !bannerText) return;

        banner.classList.remove('hidden');
        downloadBtn?.classList.add('hidden');
        installBtn?.classList.add('hidden');

        if (payload.status === 'available') {
            bannerText.textContent = `Nova versão v${payload.version} disponível no GitHub.`;
            if (downloadBtn) {
                downloadBtn.disabled = false;
                downloadBtn.textContent = 'Baixar atualização';
                downloadBtn.classList.remove('hidden');
            }
        } else if (payload.status === 'downloading') {
            bannerText.textContent = `Baixando atualização... ${payload.percent}%`;
        } else if (payload.status === 'downloaded') {
            bannerText.textContent = 'Atualização baixada! Pronta para aplicar.';
            installBtn?.classList.remove('hidden');
        } else if (payload.status === 'error') {
            bannerText.textContent = `Não foi possível verificar/baixar atualização: ${payload.message}`;
        }
    });
}

// Mapa de provedores suportados detectados automaticamente após o @
const DOMAIN_SMTP_MAP = {
    'gmail.com': { label: 'Gmail', host: 'smtp.gmail.com', port: 587, secure: false },
    'googlemail.com': { label: 'Gmail', host: 'smtp.gmail.com', port: 587, secure: false },

    'hotmail.com': { label: 'Hotmail / Outlook', host: 'smtp.office365.com', port: 587, secure: false },
    'hotmail.com.br': { label: 'Hotmail Brasil', host: 'smtp.office365.com', port: 587, secure: false },
    'outlook.com': { label: 'Outlook', host: 'smtp.office365.com', port: 587, secure: false },
    'outlook.com.br': { label: 'Outlook Brasil', host: 'smtp.office365.com', port: 587, secure: false },
    'live.com': { label: 'Microsoft Live', host: 'smtp.office365.com', port: 587, secure: false },
    'msn.com': { label: 'MSN / Microsoft', host: 'smtp.office365.com', port: 587, secure: false },

    'yahoo.com': { label: 'Yahoo Mail', host: 'smtp.mail.yahoo.com', port: 465, secure: true },
    'yahoo.com.br': { label: 'Yahoo Mail Brasil', host: 'smtp.mail.yahoo.com', port: 465, secure: true },

    'icloud.com': { label: 'iCloud Mail', host: 'smtp.mail.me.com', port: 587, secure: false },
    'me.com': { label: 'Apple Me / iCloud', host: 'smtp.mail.me.com', port: 587, secure: false },
    'mac.com': { label: 'Apple Mac / iCloud', host: 'smtp.mail.me.com', port: 587, secure: false },

    'zoho.com': { label: 'Zoho Mail', host: 'smtp.zoho.com', port: 465, secure: true },
    'zohomail.com': { label: 'Zoho Mail', host: 'smtp.zoho.com', port: 465, secure: true },

    'uol.com.br': { label: 'UOL Mail', host: 'smtps.uol.com.br', port: 465, secure: true },
    'bol.com.br': { label: 'BOL Mail', host: 'smtps.bol.com.br', port: 465, secure: true },
    'terra.com.br': { label: 'Terra Mail', host: 'smtp.terra.com.br', port: 587, secure: false },
};

function detectSmtpByEmail(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const atIndex = cleanEmail.lastIndexOf('@');
    if (atIndex === -1 || atIndex === cleanEmail.length - 1) {
        return null;
    }

    const domain = cleanEmail.slice(atIndex + 1);
    return DOMAIN_SMTP_MAP[domain] || { custom: true, domain };
}

function updateDetectedProviderUI(email) {
    const detected = detectSmtpByEmail(email);
    const customFields = document.getElementById('customSmtpFields');
    const hostInput = document.getElementById('smtpHost');
    const portInput = document.getElementById('smtpPort');
    const secureInput = document.getElementById('smtpSecure');

    if (!detected) {
        customFields.classList.add('hidden');
        return;
    }

    if (detected.custom) {
        customFields.classList.remove('hidden');
        return;
    }

    hostInput.value = detected.host;
    portInput.value = detected.port;
    secureInput.checked = detected.secure;
    customFields.classList.add('hidden');
}

// Detecta o provedor enquanto a pessoa digita o e-mail
document.getElementById('fromEmail').addEventListener('input', (e) => {
    updateDetectedProviderUI(e.target.value);
});

// Carrega dados iniciais ao abrir a tela
window.addEventListener('DOMContentLoaded', () => {
    loadSenderConfig();
    loadRecipients();
});

document.getElementById('toggleSenderBtn').addEventListener('click', () => {
    document.getElementById('senderForm').classList.remove('hidden');
    document.getElementById('senderSummary').classList.add('hidden');
    document.getElementById('toggleSenderBtn').classList.add('hidden');
});

function showSavedSenderSummary(senderName, fromEmail) {
    document.getElementById('summarySenderText').textContent = `${senderName} <${fromEmail}>`;
    document.getElementById('senderForm').classList.add('hidden');
    document.getElementById('senderSummary').classList.remove('hidden');
    document.getElementById('toggleSenderBtn').classList.remove('hidden');
}

// 1. Buscar configuração salva do remetente (GET)
async function loadSenderConfig() {
    try {
        const res = await fetch(`${API_URL}/sender`);
        const data = await res.json();
        if (!data) return;

        document.getElementById('senderName').value = data.senderName || '';
        document.getElementById('fromEmail').value = data.fromEmail || '';
        document.getElementById('smtpHost').value = data.smtpHost || '';
        document.getElementById('smtpPort').value = data.smtpPort || 587;
        document.getElementById('smtpSecure').checked = Boolean(data.smtpSecure);
        document.getElementById('smtpPass').value = data.smtpPass || '';

        updateDetectedProviderUI(data.fromEmail);
        showSavedSenderSummary(data.senderName, data.fromEmail);
    } catch (err) {
        console.error('Erro ao carregar remetente:', err);
    }
}

// Salvar configuração do remetente + SMTP (POST)
document.getElementById('senderForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const feedback = document.getElementById('senderFeedback');
    feedback.textContent = 'Salvando...';

    const senderName = document.getElementById('senderName').value.trim();
    const fromEmail = document.getElementById('fromEmail').value.trim().toLowerCase();
    const detected = detectSmtpByEmail(fromEmail);

    let smtpHost = document.getElementById('smtpHost').value.trim();
    let smtpPort = Number(document.getElementById('smtpPort').value) || 587;
    let smtpSecure = document.getElementById('smtpSecure').checked;

    if (detected && !detected.custom) {
        smtpHost = detected.host;
        smtpPort = detected.port;
        smtpSecure = detected.secure;
    }

    if (!smtpHost) {
        feedback.textContent = 'Informe o Host SMTP do seu domínio.';
        return;
    }

    const payload = {
        senderName,
        fromEmail,
        smtpUser: fromEmail,
        smtpHost,
        smtpPort,
        smtpSecure,
        smtpPass: document.getElementById('smtpPass').value,
    };

    try {
        const res = await fetch(`${API_URL}/sender`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (res.ok) {
            feedback.textContent = '';
            showSavedSenderSummary(senderName, fromEmail);
        } else {
            feedback.textContent = data.message || 'Erro ao salvar.';
        }
    } catch (err) {
        feedback.textContent = 'Falha de conexão com o backend local.';
    }
});

// 2. Listar destinatários cadastrados (GET)
async function loadRecipients() {
    const tbody = document.getElementById('recipientsTableBody');
    try {
        const res = await fetch(`${API_URL}/emails`);
        const list = await res.json();

        if (!Array.isArray(list) || list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="muted-text">Nenhum e-mail cadastrado ainda.</td></tr>';
            return;
        }

        tbody.innerHTML = list.map((item) => `
      <tr>
        <td>${escapeHtml(item.nome || '-')}</td>
        <td>${escapeHtml(item.email)}</td>
        <td>
          <span class="badge ${escapeHtml(item.status)}">${escapeHtml(item.status)}</span>
          ${item.lastError ? `<small class="error-detail">${escapeHtml(item.lastError)}</small>` : ''}
        </td>
        <td>
          <button type="button" class="danger" data-delete-id="${item.id}">Excluir</button>
        </td>
      </tr>
    `).join('');
    } catch (err) {
        tbody.innerHTML = '<tr><td colspan="4" class="error-detail">Erro ao carregar lista.</td></tr>';
    }
}

// Excluir destinatário
document.getElementById('recipientsTableBody').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete-id]');
    if (!btn) return;

    const id = btn.getAttribute('data-delete-id');
    await fetch(`${API_URL}/emails/${id}`, { method: 'DELETE' });
    loadRecipients();
});

// Adicionar destinatário (POST)
document.getElementById('recipientForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const feedback = document.getElementById('recipientFeedback');
    const nomeInput = document.getElementById('recipientName');
    const emailInput = document.getElementById('recipientEmail');

    try {
        const res = await fetch(`${API_URL}/create-email`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nome: nomeInput.value,
                email: emailInput.value,
            }),
        });
        const data = await res.json();

        if (!res.ok) {
            feedback.textContent = data.message || 'Erro ao adicionar.';
            return;
        }

        nomeInput.value = '';
        emailInput.value = '';
        feedback.textContent = 'E-mail adicionado!';
        loadRecipients();
    } catch (err) {
        feedback.textContent = 'Erro ao conectar com servidor local.';
    }
});

// 3. Botão "Pedir ao Gemini para criar"
document.getElementById('askGeminiBtn').addEventListener('click', async () => {
    const feedback = document.getElementById('sendFeedback');
    const textarea = document.getElementById('htmlContent');

    try {
        await navigator.clipboard.writeText(GEMINI_PROMPT);
        feedback.textContent = 'Prompt copiado! Abrindo o Gemini... depois cole a mensagem HTML abaixo.';
    } catch {
        feedback.textContent = 'Abrindo o Gemini... copie o prompt e cole a mensagem HTML abaixo.';
    }

    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
    textarea.focus();
});

// Carregar arquivo index.html do computador para a textarea
const htmlFileInput = document.getElementById('htmlFileInput');
document.getElementById('uploadHtmlBtn').addEventListener('click', () => {
    htmlFileInput.click();
});

htmlFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    document.getElementById('htmlContent').value = text;
    document.getElementById('sendFeedback').textContent = `Arquivo "${file.name}" carregado!`;
    htmlFileInput.value = '';
});

// Disparar e-mails em massa (POST)
document.getElementById('sendAllBtn').addEventListener('click', async () => {
    const subject = document.getElementById('emailSubject').value.trim();
    const htmlContent = document.getElementById('htmlContent').value.trim();
    const feedback = document.getElementById('sendFeedback');
    const btn = document.getElementById('sendAllBtn');

    if (!subject || !htmlContent) {
        feedback.textContent = 'Preencha o assunto e o conteúdo HTML antes de enviar.';
        return;
    }

    btn.disabled = true;
    feedback.textContent = 'Enviando e-mails... aguarde.';

    try {
        const res = await fetch(`${API_URL}/send-emails`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subject, htmlContent }),
        });
        const data = await res.json();

        feedback.textContent = data.message || 'Concluído.';
        await loadRecipients();
    } catch (err) {
        feedback.textContent = 'Erro ao disparar e-mails.';
    } finally {
        btn.disabled = false;
    }
});

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
} s