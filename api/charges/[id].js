const { getCharge } = require('../../lib/levantpay');
module.exports = async (req, res) => {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Método não permitido.' }); }
  return getCharge(req, res);
};
