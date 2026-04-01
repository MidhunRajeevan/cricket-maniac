const authService = require('./auth.service');
const { success, error } = require('../../shared/utils/apiResponse');
const logger = require('../../shared/utils/logger');

const sendOTP = async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return error(res, 'Phone number is required', 400);
    const result = await authService.sendOTP(phone);
    return success(res, result, 'OTP sent successfully');
  } catch (err) {
    next(err);
  }
};

const verifyOTP = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) return error(res, 'Phone and OTP are required', 400);
    const verified = await authService.verifyOTP(phone, otp);
    if (!verified) return error(res, 'Invalid or expired OTP', 400);
    return success(res, { verified: true }, 'OTP verified successfully');
  } catch (err) {
    next(err);
  }
};

const register = async (req, res, next) => {
  try {
    const member = await authService.register(req.body);
    return success(res, member, 'Registration successful. Awaiting admin approval.', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { phone, password } = req.body;
    const result = await authService.login(phone, password);
    return success(res, result, 'Login successful');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return error(res, 'Refresh token is required', 400);
    const result = await authService.refreshToken(token);
    return success(res, result, 'Token refreshed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return error(res, 'Refresh token is required', 400);
    await authService.logout(token);
    return success(res, null, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
};

module.exports = { sendOTP, verifyOTP, register, login, refreshToken, logout };
