const crypto = require('crypto');

const API_BASE = 'https://www.levantpay.click/api/v1';
const PRODUCT = {
  id: '125772-003',
  name: 'Sandália Kenner Megah Slide Feel Off White',
  price: 1099
};

function json(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(status).json(body);
}

function validate(req) {
  const { name, email, document, size, quantity } = req.body || {};
  const qty = Number(quantity || 1);
  const cpf = String(document || '').replace(/\D/g, '');
  if (!name || String(name).trim().length < 2) return 'Informe seu nome completo.';
  if (!/^\S+@\S+\.\S+$/.test(String(email || ''))) return 'Informe um e-mail válido.';
  if (![11, 14].includes(cpf.length)) return 'Informe um CPF ou CNPJ válido.';
  if (!['34/35','36','37','38','39','40','41','42','43','44/45'].includes(String(size))) return 'Selecione um tamanho disponível.';
  if (!Number.isInteger(qty) || qty < 1 || qty > 5) return 'Quantidade inválida (máximo 5 unidades).';
  return null;
}

async function createCharge(req, res) {
  try {
    const apiKey = process.env.LEVANTPAY_API_KEY;
    if (!apiKey) return json(res, 503, { error: 'Configure LEVANTPAY_API_KEY nas variáveis de ambiente da Vercel.' });
    const validationError = validate(req);
    if (validationError) return json(res, 400, { error: validationError });

    const { name, email, document, size, quantity } = req.body;
    const qty = Number(quantity || 1);
    const cpf = String(document).replace(/\D/g, '');
    const amount = PRODUCT.price * qty;
    const reference = `KN-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    const response = await fetch(`${API_BASE}/charges`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount,
        description: `${PRODUCT.name} - Tam. ${size} - Qtd. ${qty}`,
        external_reference: reference,
        customer: { name: String(name).trim(), email: String(email).trim(), document: cpf }
      }),
      signal: AbortSignal.timeout(20000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return json(res, 502, { error: data.message || data.error || 'A LevantPay não conseguiu criar a cobrança.' });
    if (!data.id || !data.pix_code) return json(res, 502, { error: 'Resposta inesperada da LevantPay: cobrança ou código PIX ausente.' });

    // Sem banco de dados: o identificador é consultado diretamente na LevantPay.
    return json(res, 201, {
      id: String(data.id), reference, pix_code: data.pix_code,
      qr_image: data.qr_image || null, amount: data.amount ?? amount,
      fee: data.fee ?? null, net_amount: data.net_amount ?? null,
      status: data.status || 'pending'
    });
  } catch (error) {
    console.error('Erro ao criar cobrança:', error);
    return json(res, 500, { error: 'Falha interna ao criar cobrança.' });
  }
}

async function getCharge(req, res) {
  try {
    const apiKey = process.env.LEVANTPAY_API_KEY;
    if (!apiKey) return json(res, 503, { error: 'Configure LEVANTPAY_API_KEY nas variáveis de ambiente da Vercel.' });
    const id = String(req.query?.id || req.url.split('?')[0].split('/').filter(Boolean).pop() || '');
    if (!id) return json(res, 400, { error: 'Informe o identificador da cobrança.' });

    const response = await fetch(`${API_BASE}/charges/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return json(res, 502, { error: data.message || data.error || 'Falha ao consultar a LevantPay.' });
    return json(res, 200, {
      id: String(data.id || id),
      status: data.status || 'pending',
      paid_at: data.paid_at || null
    });
  } catch (error) {
    console.error('Erro ao consultar cobrança:', error);
    return json(res, 500, { error: 'Falha interna ao consultar pagamento.' });
  }
}

module.exports = { createCharge, getCharge };
