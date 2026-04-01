const Joi = require('joi');
const path = require('path');
const membersModel = require('./members.model');
const logger = require('../../shared/utils/logger');

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  address: Joi.string().optional().allow(''),
  email: Joi.string().email().optional().allow(''),
  date_of_birth: Joi.date().iso().optional(),
  cricket_position: Joi.string()
    .valid('batter', 'bowler', 'all_rounder', 'wicket_keeper', 'batting_all_rounder', 'bowling_all_rounder')
    .optional(),
  batting_style: Joi.string().max(50).optional().allow(''),
  bowling_style: Joi.string().max(50).optional().allow(''),
  jersey_number: Joi.number().integer().min(1).max(999).optional(),
  emergency_contact: Joi.string().pattern(/^\d{10}$/).optional().allow(''),
});

const getProfile = async (memberId) => {
  const member = await membersModel.findById(memberId);
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  return member;
};

const updateProfile = async (memberId, data) => {
  const { error, value } = updateProfileSchema.validate(data, { allowUnknown: false });
  if (error) throw { statusCode: 400, message: error.details[0].message };

  const member = await membersModel.update(memberId, value);
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  return member;
};

const uploadPhoto = async (memberId, file) => {
  if (!file) throw { statusCode: 400, message: 'No file uploaded' };
  const photoUrl = `/uploads/${file.filename}`;
  const member = await membersModel.updatePhoto(memberId, photoUrl);
  logger.info(`Photo updated for member ${memberId}: ${photoUrl}`);
  return { photo_url: member.photo_url };
};

const getPendingMembers = async () => {
  return membersModel.getPendingMembers();
};

const approveMember = async (memberId, adminId) => {
  const member = await membersModel.findById(memberId);
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  if (member.status !== 'pending') throw { statusCode: 400, message: 'Member is not in pending status' };

  const updated = await membersModel.approveMember(memberId, adminId);
  logger.info(`Member ${memberId} approved by admin ${adminId}`);
  return updated;
};

const rejectMember = async (memberId, adminId) => {
  const member = await membersModel.findById(memberId);
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  if (member.status !== 'pending') throw { statusCode: 400, message: 'Member is not in pending status' };

  const updated = await membersModel.rejectMember(memberId, adminId);
  logger.info(`Member ${memberId} rejected by admin ${adminId}`);
  return updated;
};

const getAllMembers = async (filters) => {
  return membersModel.findAll(filters);
};

const getMemberById = async (memberId) => {
  const member = await membersModel.findById(memberId);
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  return member;
};

const suspendMember = async (memberId) => {
  const member = await membersModel.findById(memberId);
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  const updated = await membersModel.suspendMember(memberId);
  logger.info(`Member ${memberId} suspended`);
  return updated;
};

module.exports = {
  getProfile,
  updateProfile,
  uploadPhoto,
  getPendingMembers,
  approveMember,
  rejectMember,
  getAllMembers,
  getMemberById,
  suspendMember,
};
