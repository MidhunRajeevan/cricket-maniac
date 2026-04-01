const crypto = require('crypto');
const paymentsService = require('./payments.service');
const { success, error } = require('../../shared/utils/apiResponse');
const logger = require('../../shared/utils/logger');

const createMonthlyDues = async (req, res, next) => {
  try {
    const { month, year, amount } = req.body;
    if (!month || !year || !amount) return error(res, 'month, year and amount are required', 400);
    const result = await paymentsService.createMonthlyDues(month, parseInt(year), parseInt(amount), req.user.id);
    return success(res, result, `Monthly dues created for ${month} ${year}`, 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getMemberDues = async (req, res, next) => {
  try {
    const result = await paymentsService.getMemberDues(req.user.id);
    return success(res, result, 'Dues fetched');
  } catch (err) { next(err); }
};

const getAllDues = async (req, res, next) => {
  try {
    const result = await paymentsService.getAllDues(req.query);
    return success(res, result, 'All dues fetched');
  } catch (err) { next(err); }
};

const initiateDuePayment = async (req, res, next) => {
  try {
    const result = await paymentsService.initiateDuePayment(req.params.dueId, req.user.id);
    return success(res, result, 'Payment initiated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const waiveDue = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) return error(res, 'reason is required', 400);
    const due = await paymentsService.waiveDue(req.params.dueId, req.user.id, reason);
    return success(res, due, 'Due waived');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const { paymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!paymentId) return error(res, 'paymentId is required', 400);
    const result = await paymentsService.verifyDuePayment(paymentId, {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    });
    return success(res, result, 'Payment verified');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const initiateGenericPayment = async (req, res, next) => {
  try {
    const { type, amount, referenceId, description } = req.body;
    if (!type || !amount) return error(res, 'type and amount are required', 400);
    const result = await paymentsService.initiateGenericPayment(type, parseInt(amount), referenceId, req.user.id, description);
    return success(res, result, 'Payment initiated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getPaymentHistory = async (req, res, next) => {
  try {
    const history = await paymentsService.getPaymentHistory(req.user.id);
    return success(res, history, 'Payment history fetched');
  } catch (err) { next(err); }
};

const getFinancialReport = async (req, res, next) => {
  try {
    const report = await paymentsService.getFinancialReport(req.user.id);
    return success(res, report, 'Financial report fetched');
  } catch (err) { next(err); }
};

const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (webhookSecret && signature) {
      const body = JSON.stringify(req.body);
      const expected = crypto
        .createHmac('sha256', webhookSecret)
        .update(body)
        .digest('hex');
      if (expected !== signature) {
        logger.warn('Razorpay webhook signature mismatch');
        return res.status(200).json({ received: true }); // always 200
      }
    }

    await paymentsService.handleWebhookEvent(req.body.event, req.body);
    res.status(200).json({ received: true });
  } catch (err) {
    logger.error('Webhook error', err);
    res.status(200).json({ received: true }); // always 200
  }
};

module.exports = {
  createMonthlyDues,
  getMemberDues,
  getAllDues,
  initiateDuePayment,
  waiveDue,
  verifyPayment,
  initiateGenericPayment,
  getPaymentHistory,
  getFinancialReport,
  handleWebhook,
};
