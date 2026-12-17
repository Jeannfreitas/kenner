module.exports = async (_req, res) => {
  return res.status(200).json({ ok: true, mode: 'static-frontend-plus-serverless-payment-api', paymentProvider: 'LevantPay', database: false });
};
