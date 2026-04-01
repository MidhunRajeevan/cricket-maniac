const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const Joi = require('joi');
const authModel = require('./auth.model');
const logger = require('../../shared/utils/logger');

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  phone: Joi.string().pattern(/^\d{10}$/).required().messages({
    'string.pattern.base': 'Phone must be a 10-digit number',
  }),
  password: Joi.string().min(6).required(),
  address: Joi.string().optional().allow(''),
  cricket_position: Joi.string()
    .valid('batter', 'bowler', 'all_rounder', 'wicket_keeper', 'batting_all_rounder', 'bowling_all_rounder')
    .required(),
  email: Joi.string().email().optional().allow(''),
});

const loginSchema = Joi.object({
  phone: Joi.string().pattern(/^\d{10}$/).required(),
  password: Joi.string().required(),
});

const sendOTP = async (phone) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await authModel.createOtp(phone, otp, expiresAt);
  logger.info(`OTP for ${phone}: ${otp}`);
  // TODO: Send via Twilio SMS
  return { message: 'OTP sent' };
};

const verifyOTP = async (phone, otpCode) => {
  const otp = await authModel.findValidOtp(phone, otpCode);
  if (!otp) return false;
  await authModel.markOtpVerified(otp.id);
  return true;
};

const register = async (data) => {
  const { error, value } = registerSchema.validate(data);
  if (error) throw { statusCode: 400, message: error.details[0].message };

  const verified = await authModel.findVerifiedOtp(value.phone);
  if (!verified) throw { statusCode: 400, message: 'Phone not verified. Please verify OTP first.' };

  const existing = await authModel.findByPhone(value.phone);
  if (existing) throw { statusCode: 409, message: 'Phone number already registered' };

  const password_hash = await bcrypt.hash(value.password, 12);

  const member = await authModel.create({
    name: value.name,
    phone: value.phone,
    email: value.email || null,
    password_hash,
    address: value.address || null,
    cricket_position: value.cricket_position,
    role: 'member',
    status: 'pending',
  });

  return member;
};

const login = async (phone, password) => {
  const { error } = loginSchema.validate({ phone, password });
  if (error) throw { statusCode: 400, message: error.details[0].message };

  const member = await authModel.findByPhone(phone);
  if (!member) throw { statusCode: 401, message: 'Invalid credentials' };

  if (member.status === 'pending') {
    throw { statusCode: 403, message: 'Your account is pending admin approval' };
  }
  if (member.status === 'rejected') {
    throw { statusCode: 403, message: 'Your account has been rejected' };
  }
  if (member.status === 'suspended') {
    throw { statusCode: 403, message: 'Your account has been suspended' };
  }

  const valid = await bcrypt.compare(password, member.password_hash);
  if (!valid) throw { statusCode: 401, message: 'Invalid credentials' };

  const accessToken = jwt.sign(
    { id: member.id, role: member.role, phone: member.phone },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  const refreshToken = uuidv4();
  const refreshExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await authModel.saveRefreshToken(member.id, refreshToken, refreshExpiresAt);

  const { password_hash: _, ...memberData } = member;

  return { member: memberData, accessToken, refreshToken };
};

const refreshToken = async (token) => {
  const record = await authModel.findRefreshToken(token);
  if (!record) throw { statusCode: 401, message: 'Invalid or expired refresh token' };

  const member = await authModel.findById(record.member_id);
  if (!member) throw { statusCode: 401, message: 'Member not found' };

  const accessToken = jwt.sign(
    { id: member.id, role: member.role, phone: member.phone },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return { accessToken };
};

const logout = async (token) => {
  await authModel.deleteRefreshToken(token);
};

module.exports = { sendOTP, verifyOTP, register, login, refreshToken, logout };
