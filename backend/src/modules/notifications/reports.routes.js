const express = require('express');
const router = express.Router();
const reports = require('../../shared/utils/reports');
const { success } = require('../../shared/utils/apiResponse');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

const adminOnly = [authenticate, requireRole(['admin', 'owner'])];

router.get('/dashboard', ...adminOnly, async (req, res, next) => {
  try {
    const data = await reports.getDashboardStats();
    return success(res, data, 'Dashboard stats fetched');
  } catch (err) { next(err); }
});

router.get('/members', ...adminOnly, async (req, res, next) => {
  try {
    const data = await reports.getMemberReport(req.query);
    return success(res, data, 'Member report fetched');
  } catch (err) { next(err); }
});

router.get('/financial', ...adminOnly, async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const data = await reports.getFinancialReport(
      month || new Date().toLocaleString('default', { month: 'long' }),
      year || new Date().getFullYear()
    );
    return success(res, data, 'Financial report fetched');
  } catch (err) { next(err); }
});

router.get('/matches', ...adminOnly, async (req, res, next) => {
  try {
    const data = await reports.getMatchReport(req.query.season);
    return success(res, data, 'Match report fetched');
  } catch (err) { next(err); }
});

router.get('/charity', ...adminOnly, async (req, res, next) => {
  try {
    const data = await reports.getCharityReport();
    return success(res, data, 'Charity report fetched');
  } catch (err) { next(err); }
});

module.exports = router;
