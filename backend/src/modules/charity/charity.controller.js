const charityService = require('./charity.service');
const charityModel = require('./charity.model');
const { success, error } = require('../../shared/utils/apiResponse');

const createCause = async (req, res, next) => {
  try {
    const cause = await charityService.createCause(req.body, req.user.id);
    return success(res, cause, 'Cause created', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAllCauses = async (req, res, next) => {
  try {
    const result = await charityService.getAllCauses(req.query);
    return success(res, result, 'Causes fetched');
  } catch (err) { next(err); }
};

const getCauseById = async (req, res, next) => {
  try {
    const cause = await charityModel.findById(req.params.id);
    if (!cause) return error(res, 'Cause not found', 404);
    return success(res, cause, 'Cause fetched');
  } catch (err) { next(err); }
};

const getCauseSummary = async (req, res, next) => {
  try {
    const summary = await charityService.getCauseSummary(req.params.id);
    return success(res, summary, 'Cause summary fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const updateCause = async (req, res, next) => {
  try {
    const cause = await charityService.updateCause(req.params.id, req.body, req.user.id);
    return success(res, cause, 'Cause updated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const completeCause = async (req, res, next) => {
  try {
    const cause = await charityService.completeCause(req.params.id, req.user.id);
    return success(res, cause, 'Cause completed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const contribute = async (req, res, next) => {
  try {
    const { amount, note, is_anonymous } = req.body;
    if (!amount) return error(res, 'amount is required', 400);
    const result = await charityService.contribute(req.params.id, req.user.id, parseInt(amount), note, is_anonymous);
    return success(res, result, 'Contribution initiated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const confirmContribution = async (req, res, next) => {
  try {
    const result = await charityService.confirmContribution(req.params.id, req.user.id, req.body);
    return success(res, result, 'Contribution confirmed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getMemberHistory = async (req, res, next) => {
  try {
    const result = await charityService.getMemberContributions(req.user.id);
    return success(res, result, 'Contribution history fetched');
  } catch (err) { next(err); }
};

const getCharityStats = async (req, res, next) => {
  try {
    const stats = await charityService.getCharityStats(req.user.id);
    return success(res, stats, 'Charity stats fetched');
  } catch (err) { next(err); }
};

module.exports = {
  createCause, getAllCauses, getCauseById, getCauseSummary,
  updateCause, completeCause, contribute, confirmContribution,
  getMemberHistory, getCharityStats,
};
