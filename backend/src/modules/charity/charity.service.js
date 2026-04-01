const Joi = require('joi');
const charityModel = require('./charity.model');
const paymentsService = require('../payments/payments.service');
const paymentsModel = require('../payments/payments.model');
const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

const createCauseSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().optional().allow(''),
  target_amount: Joi.number().integer().min(1).required(),
  beneficiary_name: Joi.string().optional().allow(''),
  beneficiary_details: Joi.string().optional().allow(''),
  banner_url: Joi.string().uri().optional().allow(''),
  start_date: Joi.date().iso().optional(),
  end_date: Joi.date().iso().optional(),
});

const createCause = async (data, adminId) => {
  const { error, value } = createCauseSchema.validate(data);
  if (error) throw { statusCode: 400, message: error.details[0].message };
  if (value.end_date && value.start_date && new Date(value.end_date) <= new Date(value.start_date)) {
    throw { statusCode: 400, message: 'end_date must be after start_date' };
  }
  const cause = await charityModel.createCause({ ...value, created_by: adminId });
  const members = await query(`SELECT name, phone FROM members WHERE status = 'active'`);
  logger.info(`Charity cause "${cause.title}" created — notifying ${members.rows.length} members`);
  return cause;
};

const updateCause = async (causeId, data, adminId) => {
  const cause = await charityModel.findById(causeId);
  if (!cause) throw { statusCode: 404, message: 'Cause not found' };
  return charityModel.update(causeId, data);
};

const completeCause = async (causeId, adminId) => {
  const cause = await charityModel.findById(causeId);
  if (!cause) throw { statusCode: 404, message: 'Cause not found' };
  if (cause.status !== 'active') throw { statusCode: 400, message: 'Only active causes can be completed' };
  return charityModel.updateStatus(causeId, 'completed');
};

const contribute = async (causeId, memberId, amount, note, isAnonymous) => {
  const cause = await charityModel.findById(causeId);
  if (!cause) throw { statusCode: 404, message: 'Cause not found' };
  if (cause.status !== 'active') throw { statusCode: 400, message: 'This cause is no longer accepting contributions' };
  if (!amount || amount <= 0) throw { statusCode: 400, message: 'Amount must be greater than 0' };

  const paymentResult = await paymentsService.initiateGenericPayment(
    'charity', amount, causeId, memberId,
    `Charity contribution — ${cause.title}`
  );

  logger.info(`Contribution of ${amount} initiated for cause ${cause.title} by member ${memberId}`);
  return {
    causeId,
    amount,
    paymentOrder: paymentResult.razorpayOrder,
    paymentId: paymentResult.payment.id,
  };
};

const confirmContribution = async (causeId, memberId, paymentData) => {
  const { paymentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = paymentData;

  const payment = await paymentsModel.findPaymentById(paymentId);
  if (!payment) throw { statusCode: 404, message: 'Payment not found' };

  // Verify payment
  const verified = await paymentsService.verifyGenericPayment(paymentId, {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });

  // Save contribution record
  const contribution = await charityModel.addContribution({
    cause_id: causeId,
    member_id: memberId,
    amount: payment.amount,
    payment_id: paymentId,
    note: paymentData.note || null,
    is_anonymous: paymentData.is_anonymous || false,
  });

  // Update collected amount
  const updatedCause = await charityModel.updateCollectedAmount(causeId, payment.amount);

  // Auto-complete if target reached
  if (updatedCause.target_amount && updatedCause.collected_amount >= updatedCause.target_amount) {
    await charityModel.updateStatus(causeId, 'completed');
    logger.info(`Cause "${updatedCause.title}" fully funded and auto-completed`);
  }

  logger.info(`Contribution of ${payment.amount} confirmed for cause ${causeId}`);
  return contribution;
};

const getCauseSummary = async (causeId) => {
  const summary = await charityModel.getCauseSummary(causeId);
  if (!summary) throw { statusCode: 404, message: 'Cause not found' };
  return summary;
};

const getMemberContributions = async (memberId) => {
  const contributions = await charityModel.getMemberContributions(memberId);
  const total = contributions.reduce((sum, c) => sum + c.amount, 0);
  return { contributions, total_contributed: total };
};

const getAllCauses = async (filters) => charityModel.findAll(filters);

const getCharityStats = async (adminId) => charityModel.getTotalCharityStats();

module.exports = {
  createCause, updateCause, completeCause, contribute, confirmContribution,
  getCauseSummary, getMemberContributions, getAllCauses, getCharityStats,
};
