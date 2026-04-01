const biddingService = require('./bidding.service');
const guestPlayersService = require('./guest_players.service');
const { success, error } = require('../../shared/utils/apiResponse');

const createAuction = async (req, res, next) => {
  try {
    const result = await biddingService.createAuction(req.user.id, req.body.season);
    return success(res, result, 'Auction created', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const startAuction = async (req, res, next) => {
  try {
    const result = await biddingService.startAuction(req.params.id, req.user.id);
    return success(res, result, 'Auction started');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const startNextPlayer = async (req, res, next) => {
  try {
    const result = await biddingService.startNextPlayer(req.params.id, req.user.id);
    return success(res, result, 'Next player loaded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const placeBid = async (req, res, next) => {
  try {
    const { auctionPlayerId, teamId, amount } = req.body;
    if (!auctionPlayerId || !teamId || !amount) {
      return error(res, 'auctionPlayerId, teamId and amount are required', 400);
    }
    const bid = await biddingService.placeBid(req.params.id, auctionPlayerId, teamId, req.user.id, amount);
    return success(res, bid, 'Bid placed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const sellPlayer = async (req, res, next) => {
  try {
    const { auctionPlayerId } = req.body;
    if (!auctionPlayerId) return error(res, 'auctionPlayerId is required', 400);
    const result = await biddingService.sellPlayer(auctionPlayerId, req.user.id);
    return success(res, result, 'Player sold');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const markUnsold = async (req, res, next) => {
  try {
    const { auctionPlayerId } = req.body;
    if (!auctionPlayerId) return error(res, 'auctionPlayerId is required', 400);
    const result = await biddingService.markUnsold(auctionPlayerId, req.user.id);
    return success(res, result, 'Player marked unsold');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const completeAuction = async (req, res, next) => {
  try {
    const result = await biddingService.completeAuction(req.params.id, req.user.id);
    return success(res, result, 'Auction completed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAuctionStatus = async (req, res, next) => {
  try {
    const status = await biddingService.getAuctionStatus(req.params.id);
    return success(res, status, 'Auction status fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getBidHistory = async (req, res, next) => {
  try {
    const history = await biddingService.getBidHistory(req.params.id);
    return success(res, history, 'Bid history fetched');
  } catch (err) {
    next(err);
  }
};

const getActiveAuction = async (req, res, next) => {
  try {
    const auction = await biddingService.getActiveAuction();
    return success(res, auction, auction ? 'Active auction found' : 'No active auction');
  } catch (err) {
    next(err);
  }
};

// ── Guest Players ──────────────────────────────────────────────────
const registerGuestPlayer = async (req, res, next) => {
  try {
    const guest = await guestPlayersService.registerGuestPlayer(req.body);
    return success(res, guest, 'Guest player registration submitted — awaiting admin approval', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const approveGuestPlayer = async (req, res, next) => {
  try {
    const guest = await guestPlayersService.approveGuestPlayer(req.params.id, req.user.id);
    return success(res, guest, 'Guest player approved');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const rejectGuestPlayer = async (req, res, next) => {
  try {
    const guest = await guestPlayersService.rejectGuestPlayer(req.params.id, req.user.id);
    return success(res, guest, 'Guest player rejected');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAllGuestPlayers = async (req, res, next) => {
  try {
    const guests = await guestPlayersService.getAllGuestPlayers(req.query);
    return success(res, guests, 'Guest players fetched');
  } catch (err) { next(err); }
};

const getGuestPlayer = async (req, res, next) => {
  try {
    const guest = await guestPlayersService.getGuestPlayer(req.params.id);
    return success(res, guest, 'Guest player fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

// ── Auction Fee Config ─────────────────────────────────────────────
const configureAuctionFees = async (req, res, next) => {
  try {
    const config = await biddingService.configureEnrollmentFees(req.params.id, req.body, req.user.id);
    return success(res, config, 'Fee configuration saved');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const setMemberDiscount = async (req, res, next) => {
  try {
    const { member_id, discounted_fee, reason } = req.body;
    if (!member_id || discounted_fee === undefined) {
      return error(res, 'member_id and discounted_fee are required', 400);
    }
    const discount = await biddingService.setMemberDiscount(
      req.params.id, member_id, discounted_fee, reason, req.user.id
    );
    return success(res, discount, 'Member discount set', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const removeMemberDiscount = async (req, res, next) => {
  try {
    await biddingService.removeMemberDiscount(req.params.id, req.params.memberId, req.user.id);
    return success(res, null, 'Member discount removed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAuctionFeeConfig = async (req, res, next) => {
  try {
    const config = await biddingService.getAuctionFeeConfig(req.params.id, req.user?.id);
    return success(res, config, 'Fee config fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

// ── Enrollment ─────────────────────────────────────────────────────
const openEnrollment = async (req, res, next) => {
  try {
    const result = await biddingService.openEnrollment(req.params.id, req.body, req.user.id);
    return success(res, result, 'Enrollment opened');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const enrollMember = async (req, res, next) => {
  try {
    const result = await biddingService.enrollMember(req.params.id, req.user.id);
    return success(res, result, 'Enrolled successfully — please complete payment', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const enrollGuestPlayer = async (req, res, next) => {
  try {
    const { guest_player_id } = req.body;
    if (!guest_player_id) return error(res, 'guest_player_id is required', 400);
    const result = await biddingService.enrollGuestPlayer(req.params.id, guest_player_id);
    return success(res, result, 'Guest enrolled — please complete payment', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const confirmEnrollmentPayment = async (req, res, next) => {
  try {
    const { enrollment_id, ...paymentData } = req.body;
    if (!enrollment_id) return error(res, 'enrollment_id is required', 400);
    const result = await biddingService.confirmEnrollmentPayment(enrollment_id, paymentData);
    return success(res, result, 'Payment confirmed — you are in the auction pool');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const closeEnrollment = async (req, res, next) => {
  try {
    const result = await biddingService.closeEnrollment(req.params.id, req.user.id);
    return success(res, result, 'Enrollment closed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getEnrollments = async (req, res, next) => {
  try {
    const result = await biddingService.getEnrollments(req.params.id);
    return success(res, result, 'Enrollments fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

module.exports = {
  createAuction,
  startAuction,
  startNextPlayer,
  placeBid,
  sellPlayer,
  markUnsold,
  completeAuction,
  getAuctionStatus,
  getBidHistory,
  getActiveAuction,
  // Guest players
  registerGuestPlayer,
  approveGuestPlayer,
  rejectGuestPlayer,
  getAllGuestPlayers,
  getGuestPlayer,
  // Fee config
  configureAuctionFees,
  setMemberDiscount,
  removeMemberDiscount,
  getAuctionFeeConfig,
  // Enrollment
  openEnrollment,
  enrollMember,
  enrollGuestPlayer,
  confirmEnrollmentPayment,
  closeEnrollment,
  getEnrollments,
};
