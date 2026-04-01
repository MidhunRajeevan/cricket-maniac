const membersService = require('./members.service');
const { success, error } = require('../../shared/utils/apiResponse');

const getProfile = async (req, res, next) => {
  try {
    const member = await membersService.getProfile(req.user.id);
    return success(res, member, 'Profile fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const member = await membersService.updateProfile(req.user.id, req.body);
    return success(res, member, 'Profile updated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const uploadPhoto = async (req, res, next) => {
  try {
    const result = await membersService.uploadPhoto(req.user.id, req.file);
    return success(res, result, 'Photo uploaded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getPendingMembers = async (req, res, next) => {
  try {
    const members = await membersService.getPendingMembers();
    return success(res, members, 'Pending members fetched');
  } catch (err) {
    next(err);
  }
};

const approveMember = async (req, res, next) => {
  try {
    const member = await membersService.approveMember(req.params.id, req.user.id);
    return success(res, member, 'Member approved');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const rejectMember = async (req, res, next) => {
  try {
    const member = await membersService.rejectMember(req.params.id, req.user.id);
    return success(res, member, 'Member rejected');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAllMembers = async (req, res, next) => {
  try {
    const result = await membersService.getAllMembers(req.query);
    return success(res, result, 'Members fetched');
  } catch (err) {
    next(err);
  }
};

const getMemberById = async (req, res, next) => {
  try {
    const member = await membersService.getMemberById(req.params.id);
    return success(res, member, 'Member fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const suspendMember = async (req, res, next) => {
  try {
    const member = await membersService.suspendMember(req.params.id);
    return success(res, member, 'Member suspended');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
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
