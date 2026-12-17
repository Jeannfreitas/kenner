const { createCharge } = require('../lib/levantpay');
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Método não permitido.' }); }
  return createCharge(req, res);
};
