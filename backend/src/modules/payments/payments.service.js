const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const paymentsModel = require('./payments.model');
const razorpay = require('../../shared/config/razorpay');
const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

// ─── HELPERS ───────────────────────────────────────────────────────────────

const getLastDayOfMonth = (monthName, year) => {
  const monthIndex = new Date(`${monthName} 1, ${year}`).getMonth();
  return new Date(year, monthIndex + 1, 0);
};

const isMockOrder = (orderId) => orderId && orderId.startsWith('mock_order_');

const createRazorpayOrder = async (amountPaise, currency, receipt, notes = {}) => {
  if (!razorpay) {
    // Mock order for development
    return {
      id: `mock_order_${uuidv4()}`,
      amount: amountPaise,
      currency,
      receipt,
      status: 'created',
      mock: true,
    };
  }
  return razorpay.orders.create({
    amount: amountPaise,
    currency,
    receipt,
    notes,
  });
};

const verifyRazorpaySignature = (orderId, paymentId, signature) => {
  if (!process.env.RAZORPAY_KEY_SECRET) return true; // skip in mock mode
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
};

// ─── DUES ──────────────────────────────────────────────────────────────────

const createMonthlyDues = async (month, year, amount, adminId) => {
  const membersResult = await query(`SELECT id FROM members WHERE status = 'active'`);
  const members = membersResult.rows;

  if (members.length === 0) throw { statusCode: 400, message: 'No active members found' };

  const dueDate = getLastDayOfMonth(month, year);
  const title = `Monthly Due — ${month} ${year}`;
  let created = 0;
  let skipped = 0;

  for (const m of members) {
    // Check if due already exists for this member/month/year
    const existing = await query(
      `SELECT id FROM dues WHERE member_id = $1 AND month = $2 AND year = $3`,
      [m.id, month, year]
    );
    if (existing.rows.length > 0) { skipped++; continue; }

    await paymentsModel.createDue(m.id, title, amount, dueDate, month, year, adminId);
    created++;
  }

  logger.info(`Monthly dues created: ${created} new, ${skipped} skipped (${month} ${year})`);
  return { created, skipped, month, year, amount };
};

const getMemberDues = async (memberId) => {
  const dues = await paymentsModel.findDuesByMember(memberId);
  const pending = dues.filter(d => d.status === 'pending');
  const overdue = dues.filter(d => d.status === 'overdue');
  const paid = dues.filter(d => d.status === 'paid');
  const waived = dues.filter(d => d.status === 'waived');

  const totalOwed = [...pending, ...overdue].reduce((sum, d) => sum + d.amount, 0);
  const totalPaid = paid.reduce((sum, d) => sum + d.amount, 0);

  return { dues, pending, overdue, paid, waived, totalOwed, totalPaid };
};

const getAllDues = async (filters) => {
  return paymentsModel.findAllDues(filters);
};

const initiateDuePayment = async (dueId, memberId) => {
  const due = await paymentsModel.findDueById(dueId);
  if (!due) throw { statusCode: 404, message: 'Due not found' };
  if (due.member_id !== memberId) throw { statusCode: 403, message: 'This due does not belong to you' };
  if (!['pending', 'overdue'].includes(due.status)) {
    throw { statusCode: 400, message: `Due is already ${due.status}` };
  }

  const razorpayOrder = await createRazorpayOrder(
    due.amount * 100,
    'INR',
    dueId,
    { due_id: dueId, member_id: memberId }
  );

  const payment = await paymentsModel.createPayment({
    memberId,
    paymentType: 'monthly_due',
    amount: due.amount,
    razorpayOrderId: razorpayOrder.id,
    referenceId: dueId,
    referenceType: 'due',
    description: due.title,
  });

  logger.info(`Payment initiated for due ${dueId} by member ${memberId} — order: ${razorpayOrder.id}`);
  return { payment, razorpayOrder };
};

const verifyDuePayment = async (paymentId, razorpayData) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = razorpayData;

  const payment = await paymentsModel.findPaymentById(paymentId);
  if (!payment) throw { statusCode: 404, message: 'Payment not found' };
  if (payment.status === 'paid') throw { statusCode: 400, message: 'Payment already verified' };

  // Skip signature check for mock orders
  if (!isMockOrder(razorpay_order_id)) {
    const valid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!valid) throw { statusCode: 400, message: 'Invalid payment signature' };
  }

  const updated = await paymentsModel.updatePaymentStatus(paymentId, 'paid', {
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  // Update the due to paid
  if (payment.reference_type === 'due' && payment.reference_id) {
    await paymentsModel.updateDueStatus(payment.reference_id, 'paid');
  }

  logger.info(`Payment ${paymentId} verified and marked paid`);
  return updated;
};

const initiateGenericPayment = async (type, amount, referenceId, memberId, description) => {
  const validTypes = ['tournament_fee', 'event_ticket', 'charity'];
  if (!validTypes.includes(type)) throw { statusCode: 400, message: 'Invalid payment type' };

  const razorpayOrder = await createRazorpayOrder(
    amount * 100,
    'INR',
    referenceId || uuidv4(),
    { type, member_id: memberId }
  );

  const payment = await paymentsModel.createPayment({
    memberId,
    paymentType: type,
    amount,
    razorpayOrderId: razorpayOrder.id,
    referenceId: referenceId || null,
    referenceType: type,
    description: description || type,
  });

  return { payment, razorpayOrder };
};

const verifyGenericPayment = async (paymentId, razorpayData) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = razorpayData;

  const payment = await paymentsModel.findPaymentById(paymentId);
  if (!payment) throw { statusCode: 404, message: 'Payment not found' };
  if (payment.status === 'paid') throw { statusCode: 400, message: 'Payment already verified' };

  if (!isMockOrder(razorpay_order_id)) {
    const valid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!valid) throw { statusCode: 400, message: 'Invalid payment signature' };
  }

  const updated = await paymentsModel.updatePaymentStatus(paymentId, 'paid', {
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  logger.info(`Generic payment ${paymentId} verified and marked paid`);
  return updated;
};

const getPaymentHistory = async (memberId) => {
  return paymentsModel.findPaymentsByMember(memberId);
};

const getFinancialReport = async (adminId) => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [base, monthlyCollected, yearlyResult] = await Promise.all([
    paymentsModel.getFinancialSummary(),
    paymentsModel.getMonthlyCollected(currentMonth, currentYear),
    query(`
      SELECT COALESCE(SUM(amount), 0) AS collected
      FROM payments
      WHERE status = 'paid' AND EXTRACT(YEAR FROM paid_at) = $1
    `, [currentYear]),
  ]);

  return {
    ...base,
    thisMonth: { collected: monthlyCollected },
    thisYear: { collected: yearlyResult.rows[0].collected },
  };
};

const waiveDue = async (dueId, adminId, reason) => {
  const due = await paymentsModel.findDueById(dueId);
  if (!due) throw { statusCode: 404, message: 'Due not found' };
  if (due.status === 'paid') throw { statusCode: 400, message: 'Cannot waive a paid due' };

  const updated = await paymentsModel.waiveDue(dueId, adminId, reason);
  logger.info(`Due ${dueId} waived by admin ${adminId}: ${reason}`);
  return updated;
};

const checkAndMarkOverdue = async () => {
  const count = await paymentsModel.markOverdueDues();
  if (count > 0) logger.info(`Marked ${count} dues as overdue`);
  return count;
};

const handleWebhookEvent = async (event, payload) => {
  if (event === 'payment.captured') {
    const orderId = payload.payment?.entity?.order_id;
    if (!orderId) return;
    const payment = await paymentsModel.findByRazorpayOrderId(orderId);
    if (!payment || payment.status === 'paid') return;

    await paymentsModel.updatePaymentStatus(payment.id, 'paid', {
      razorpayPaymentId: payload.payment?.entity?.id,
    });

    if (payment.reference_type === 'due' && payment.reference_id) {
      await paymentsModel.updateDueStatus(payment.reference_id, 'paid');
    }

    logger.info(`Webhook: payment.captured for order ${orderId}`);
  }
};

module.exports = {
  createMonthlyDues,
  getMemberDues,
  getAllDues,
  initiateDuePayment,
  verifyDuePayment,
  initiateGenericPayment,
  verifyGenericPayment,
  getPaymentHistory,
  getFinancialReport,
  waiveDue,
  checkAndMarkOverdue,
  handleWebhookEvent,
};
