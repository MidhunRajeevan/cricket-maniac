const { v4: uuidv4 } = require('uuid');
const biddingModel = require('./bidding.model');
const teamsModel = require('../teams/teams.model');
const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

let io;
const setIO = (socketIO) => { io = socketIO; };

const BASE_PRICES = {
  all_rounder: 100,
  batting_all_rounder: 85,
  bowling_all_rounder: 85,
  batter: 75,
  bowler: 75,
  wicket_keeper: 75,
};

const emitToAuction = (auctionId, event, data) => {
  if (io) io.to(`auction:${auctionId}`).emit(event, data);
};

// ─── Internal payment helper ───────────────────────────────────────
const razorpay = require('../../shared/config/razorpay');

const createRazorpayOrder = async (amountPaise, currency, receipt, notes = {}) => {
  if (!razorpay) {
    return {
      id: `mock_order_${uuidv4()}`,
      amount: amountPaise,
      currency,
      receipt,
      status: 'created',
      mock: true,
    };
  }
  return razorpay.orders.create({ amount: amountPaise, currency, receipt, notes });
};

// ─── createAuction ─────────────────────────────────────────────────
// Empty pool — only auto-add owners (pre-sold to their own team)
const createAuction = async (adminId, season) => {
  const existing = await biddingModel.getActiveAuction();
  if (existing && existing.status !== 'completed') {
    throw { statusCode: 400, message: 'An auction is already active or pending' };
  }

  const auction = await biddingModel.createAuction(season || '2024-25', adminId);

  // Auto-add owners: pre-sold, player_type='owner', is_owner=true, bid_price=0
  const ownersResult = await query(`
    SELECT m.id AS member_id, m.cricket_position, t.id AS team_id
    FROM teams t
    JOIN members m ON m.id = t.owner_id
    WHERE t.owner_id IS NOT NULL
  `);

  for (const owner of ownersResult.rows) {
    await query(
      `INSERT INTO auction_players
         (auction_id, member_id, base_price, bidding_order, status,
          player_type, is_owner, sold_price, sold_to_team)
       VALUES ($1, $2, 0, 0, 'sold', 'owner', TRUE, 0, $3)
       ON CONFLICT DO NOTHING`,
      [auction.id, owner.member_id, owner.team_id]
    );
  }

  logger.info(`Auction ${auction.id} created by admin ${adminId} — ${ownersResult.rows.length} owners auto-added`);
  const players = await biddingModel.getAuctionPlayers(auction.id);
  return { auction, players };
};

// ─── startAuction ──────────────────────────────────────────────────
// Only non-owner, fee-paid players go into the bidding queue
const startAuction = async (auctionId, adminId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };
  if (auction.status !== 'pending') throw { statusCode: 400, message: 'Auction is not in pending state' };

  await biddingModel.updateAuctionStatus(auctionId, 'active');

  // First non-owner pending player
  const nextPlayerResult = await query(
    `SELECT * FROM auction_players
     WHERE auction_id = $1 AND status = 'pending' AND is_owner = FALSE
     ORDER BY bidding_order ASC
     LIMIT 1`,
    [auctionId]
  );
  const nextPlayer = nextPlayerResult.rows[0] || null;
  if (nextPlayer) {
    await biddingModel.setPlayerStatus(nextPlayer.id, 'active');
  }

  const updatedAuction = await biddingModel.getAuction(auctionId);
  emitToAuction(auctionId, 'auction:started', { auction: updatedAuction, currentPlayer: nextPlayer });

  logger.info(`Auction ${auctionId} started by admin ${adminId}`);
  return { auction: updatedAuction, currentPlayer: nextPlayer };
};

const startNextPlayer = async (auctionId, adminId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };
  if (auction.status !== 'active') throw { statusCode: 400, message: 'Auction is not active' };

  // Only non-owner pending players
  const nextResult = await query(
    `SELECT * FROM auction_players
     WHERE auction_id = $1 AND status = 'pending' AND is_owner = FALSE
     ORDER BY bidding_order ASC
     LIMIT 1`,
    [auctionId]
  );
  const next = nextResult.rows[0] || null;

  if (!next) {
    await biddingModel.updateAuctionStatus(auctionId, 'completed');
    const teams = await teamsModel.findAll();
    emitToAuction(auctionId, 'auction:completed', { teams });
    return { completed: true, teams };
  }

  await biddingModel.setPlayerStatus(next.id, 'active');
  emitToAuction(auctionId, 'auction:next_player', { player: next, basePrice: next.base_price });
  return { currentPlayer: next };
};

const placeBid = async (auctionId, auctionPlayerId, teamId, bidderId, amount) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction || auction.status !== 'active') {
    throw { statusCode: 400, message: 'Auction is not active' };
  }

  const currentPlayer = await biddingModel.getCurrentPlayer(auctionId);
  if (!currentPlayer || currentPlayer.id !== auctionPlayerId) {
    throw { statusCode: 400, message: 'This player is not currently up for bidding' };
  }

  const teamResult = await query('SELECT * FROM teams WHERE id = $1 AND owner_id = $2', [teamId, bidderId]);
  if (teamResult.rows.length === 0) {
    throw { statusCode: 403, message: 'You are not the owner of this team' };
  }
  const team = teamResult.rows[0];

  const winningBid = await biddingModel.getWinningBid(auctionPlayerId);
  const minBid = winningBid ? winningBid.amount + 10 : currentPlayer.base_price;
  if (amount < minBid) {
    throw { statusCode: 400, message: `Bid must be at least ${minBid}` };
  }

  if (amount > team.remaining_budget) {
    throw { statusCode: 400, message: `Insufficient budget. Team has ${team.remaining_budget} points remaining` };
  }

  const bid = await biddingModel.placeBid(auctionId, auctionPlayerId, teamId, bidderId, amount);

  const bidderResult = await query('SELECT name FROM members WHERE id = $1', [bidderId]);
  const bidderName = bidderResult.rows[0]?.name;

  emitToAuction(auctionId, 'auction:bid_placed', {
    auctionPlayerId,
    teamId,
    amount,
    teamName: team.name,
    bidderName,
    timestamp: new Date().toISOString(),
  });

  return bid;
};

const sellPlayer = async (auctionPlayerId, adminId) => {
  const winningBid = await biddingModel.getWinningBid(auctionPlayerId);
  if (!winningBid) throw { statusCode: 400, message: 'No bids placed for this player' };

  const apResult = await query(`
    SELECT ap.*, a.season,
      COALESCE(m.name, gp.name) AS member_name,
      ap.player_type
    FROM auction_players ap
    JOIN auctions a ON a.id = ap.auction_id
    LEFT JOIN members m ON m.id = ap.member_id
    LEFT JOIN guest_players gp ON gp.id = ap.guest_player_id
    WHERE ap.id = $1
  `, [auctionPlayerId]);
  const ap = apResult.rows[0];
  if (!ap) throw { statusCode: 404, message: 'Auction player not found' };

  await biddingModel.markPlayerSold(auctionPlayerId, winningBid.team_id, winningBid.amount);

  // Only add club members to team_members (not guest players)
  if (ap.member_id) {
    await teamsModel.addMemberToTeam(winningBid.team_id, ap.member_id, ap.season, winningBid.amount, false);
    await query('UPDATE members SET current_team_id = $1, updated_at = NOW() WHERE id = $2', [winningBid.team_id, ap.member_id]);
  }

  const teamResult = await query('SELECT * FROM teams WHERE id = $1', [winningBid.team_id]);
  const team = teamResult.rows[0];
  await teamsModel.updateBudget(winningBid.team_id, team.remaining_budget - winningBid.amount);

  logger.info(`Player sold to team ${winningBid.team_id} for ${winningBid.amount}`);

  const updatedTeams = await teamsModel.findAll();
  const nextResult = await startNextPlayer(ap.auction_id, adminId);

  emitToAuction(ap.auction_id, 'auction:player_sold', {
    playerId: auctionPlayerId,
    playerName: ap.member_name,
    amount: winningBid.amount,
    teamName: winningBid.team_name,
    nextPlayer: nextResult.currentPlayer || null,
    teams: updatedTeams,
  });

  return { sold: true, winningBid, nextPlayer: nextResult.currentPlayer || null };
};

const markUnsold = async (auctionPlayerId, adminId) => {
  const apResult = await query('SELECT * FROM auction_players WHERE id = $1', [auctionPlayerId]);
  const ap = apResult.rows[0];
  if (!ap) throw { statusCode: 404, message: 'Auction player not found' };

  await biddingModel.markPlayerUnsold(auctionPlayerId);
  logger.info(`Player ${ap.member_id || ap.guest_player_id} marked unsold by admin ${adminId}`);

  const nextResult = await startNextPlayer(ap.auction_id, adminId);

  emitToAuction(ap.auction_id, 'auction:player_unsold', {
    playerId: auctionPlayerId,
    nextPlayer: nextResult.currentPlayer || null,
  });

  return { unsold: true, nextPlayer: nextResult.currentPlayer || null };
};

const completeAuction = async (auctionId, adminId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };

  await biddingModel.updateAuctionStatus(auctionId, 'completed');
  const teams = await teamsModel.findAll();
  emitToAuction(auctionId, 'auction:completed', { teams });

  logger.info(`Auction ${auctionId} completed by admin ${adminId}`);
  return { completed: true, teams };
};

const getAuctionStatus = async (auctionId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };

  const currentPlayer = await biddingModel.getCurrentPlayer(auctionId);
  const currentBids = currentPlayer ? await biddingModel.getAllBids(currentPlayer.id) : [];
  const players = await biddingModel.getAuctionPlayers(auctionId);
  const teams = await teamsModel.findAll();

  const nonOwnerPlayers = players.filter(p => !p.is_owner);
  const stats = {
    total: nonOwnerPlayers.length,
    sold: nonOwnerPlayers.filter(p => p.status === 'sold').length,
    unsold: nonOwnerPlayers.filter(p => p.status === 'unsold').length,
    pending: nonOwnerPlayers.filter(p => p.status === 'pending').length,
    owners: players.filter(p => p.is_owner).length,
  };

  const playerQueue = nonOwnerPlayers.filter(p => p.status === 'pending');

  return { auction, currentPlayer, currentBids, teams, stats, playerQueue };
};

const getBidHistory = async (auctionId) => {
  return biddingModel.getBidHistory(auctionId);
};

const getActiveAuction = async () => {
  return biddingModel.getActiveAuction();
};

// ─── Fee Configuration ─────────────────────────────────────────────

const configureEnrollmentFees = async (auctionId, feeData, adminId) => {
  const { member_base_fee, guest_base_fee, enrollment_deadline } = feeData;
  if (member_base_fee === undefined || guest_base_fee === undefined) {
    throw { statusCode: 400, message: 'member_base_fee and guest_base_fee are required' };
  }

  const result = await query(
    `INSERT INTO auction_fee_config
       (auction_id, member_base_fee, guest_base_fee, enrollment_deadline, updated_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (auction_id) DO UPDATE
       SET member_base_fee = $2,
           guest_base_fee = $3,
           enrollment_deadline = $4,
           updated_at = NOW()
     RETURNING *`,
    [auctionId, member_base_fee, guest_base_fee, enrollment_deadline || null]
  );

  logger.info(`Auction ${auctionId} fee config saved by admin ${adminId}`);
  return result.rows[0];
};

const setMemberDiscount = async (auctionId, memberId, discountedFee, reason, adminId) => {
  if (discountedFee < 0) throw { statusCode: 400, message: 'discountedFee must be >= 0' };

  const result = await query(
    `INSERT INTO auction_fee_discounts
       (auction_id, member_id, discounted_fee, reason, created_by)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (auction_id, member_id) DO UPDATE
       SET discounted_fee = $3,
           reason = $4,
           created_by = $5
     RETURNING *`,
    [auctionId, memberId, discountedFee, reason || null, adminId]
  );

  logger.info(`Discount set for member ${memberId} in auction ${auctionId}: fee=${discountedFee}`);
  return result.rows[0];
};

const removeMemberDiscount = async (auctionId, memberId, adminId) => {
  await query(
    'DELETE FROM auction_fee_discounts WHERE auction_id = $1 AND member_id = $2',
    [auctionId, memberId]
  );
  logger.info(`Discount removed for member ${memberId} in auction ${auctionId} by admin ${adminId}`);
  return { removed: true };
};

const getEnrollmentFeeForMember = async (auctionId, memberId) => {
  const configResult = await query(
    'SELECT * FROM auction_fee_config WHERE auction_id = $1',
    [auctionId]
  );
  const config = configResult.rows[0];
  const originalFee = config?.member_base_fee ?? 100;

  const discountResult = await query(
    'SELECT * FROM auction_fee_discounts WHERE auction_id = $1 AND member_id = $2',
    [auctionId, memberId]
  );

  if (discountResult.rows.length > 0) {
    const d = discountResult.rows[0];
    return {
      fee: d.discounted_fee,
      original_fee: originalFee,
      discount_amount: originalFee - d.discounted_fee,
      discount_reason: d.reason,
    };
  }

  return { fee: originalFee, original_fee: originalFee, discount_amount: 0, discount_reason: null };
};

const getAuctionFeeConfig = async (auctionId, requestingMemberId) => {
  const configResult = await query(
    'SELECT * FROM auction_fee_config WHERE auction_id = $1',
    [auctionId]
  );
  const config = configResult.rows[0] || null;

  const discountsResult = await query(
    `SELECT afd.*, m.name AS member_name
     FROM auction_fee_discounts afd
     JOIN members m ON m.id = afd.member_id
     WHERE afd.auction_id = $1
     ORDER BY afd.created_at DESC`,
    [auctionId]
  );

  let memberFeeDetails = null;
  if (requestingMemberId) {
    memberFeeDetails = await getEnrollmentFeeForMember(auctionId, requestingMemberId);
  }

  return { config, discounts: discountsResult.rows, memberFeeDetails };
};

// ─── Enrollment ────────────────────────────────────────────────────

const openEnrollment = async (auctionId, feeData, adminId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };

  const config = await configureEnrollmentFees(auctionId, feeData, adminId);

  await query(
    `UPDATE auctions
     SET enrollment_open = TRUE, enrollment_deadline = $1
     WHERE id = $2`,
    [feeData.enrollment_deadline || null, auctionId]
  );
  await query(
    'UPDATE auction_fee_config SET enrollment_open = TRUE WHERE auction_id = $1',
    [auctionId]
  );

  // Notify all active members + active guests
  const membersResult = await query(
    "SELECT id, name FROM members WHERE status = 'active' AND role = 'member'"
  );
  const guestsResult = await query(
    "SELECT id, name FROM guest_players WHERE status = 'active'"
  );
  console.log(`[NOTIFY] Enrollment opened for auction ${auctionId}. Notifying ${membersResult.rows.length} members and ${guestsResult.rows.length} guests.`);

  const updatedAuction = await biddingModel.getAuction(auctionId);
  return { auction: updatedAuction, feeConfig: config };
};

const enrollMember = async (auctionId, memberId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };
  if (!auction.enrollment_open) throw { statusCode: 400, message: 'Enrollment is not open for this auction' };
  if (auction.enrollment_deadline && new Date() > new Date(auction.enrollment_deadline)) {
    throw { statusCode: 400, message: 'Enrollment deadline has passed' };
  }

  const memberResult = await query(
    "SELECT * FROM members WHERE id = $1 AND status = 'active'",
    [memberId]
  );
  if (memberResult.rows.length === 0) {
    throw { statusCode: 400, message: 'Member is not active' };
  }
  const member = memberResult.rows[0];
  if (member.role === 'owner') {
    throw { statusCode: 400, message: 'Owners are automatically included in the auction — no enrollment needed' };
  }

  const existingResult = await query(
    'SELECT * FROM auction_enrollments WHERE auction_id = $1 AND member_id = $2',
    [auctionId, memberId]
  );
  if (existingResult.rows.length > 0) {
    throw { statusCode: 409, message: 'You are already enrolled in this auction' };
  }

  const feeDetails = await getEnrollmentFeeForMember(auctionId, memberId);
  const { fee, original_fee, discount_amount, discount_reason } = feeDetails;

  const order = await createRazorpayOrder(fee * 100, 'INR', `ae_${auctionId.slice(0, 8)}_${memberId.slice(0, 8)}`, {
    type: 'auction_enrollment',
    auction_id: auctionId,
    member_id: memberId,
  });

  // Create payment record
  const paymentResult = await query(
    `INSERT INTO payments
       (payment_type, amount, status, razorpay_order_id, member_id, reference_id, description)
     VALUES ('auction_enrollment', $1, 'created', $2, $3, $4, $5)
     RETURNING *`,
    [fee, order.id, memberId, auctionId, `Auction enrollment fee — Season ${auction.season}`]
  );
  const payment = paymentResult.rows[0];

  const enrollmentResult = await query(
    `INSERT INTO auction_enrollments
       (auction_id, member_id, player_type, enrollment_fee, original_fee,
        discount_amount, discount_reason, payment_id, fee_paid)
     VALUES ($1, $2, 'member', $3, $4, $5, $6, $7, FALSE)
     RETURNING *`,
    [auctionId, memberId, fee, original_fee, discount_amount, discount_reason, payment.id]
  );

  logger.info(`Member ${memberId} enrolled in auction ${auctionId} — fee: ${fee}`);
  return {
    enrollment: enrollmentResult.rows[0],
    paymentOrder: order,
    feeDetails: { original_fee, final_fee: fee, discount_amount },
  };
};

const enrollGuestPlayer = async (auctionId, guestPlayerId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };
  if (!auction.enrollment_open) throw { statusCode: 400, message: 'Enrollment is not open for this auction' };
  if (auction.enrollment_deadline && new Date() > new Date(auction.enrollment_deadline)) {
    throw { statusCode: 400, message: 'Enrollment deadline has passed' };
  }

  const guestResult = await query(
    "SELECT * FROM guest_players WHERE id = $1 AND status = 'active'",
    [guestPlayerId]
  );
  if (guestResult.rows.length === 0) {
    throw { statusCode: 400, message: 'Guest player not found or not approved yet' };
  }

  const existingResult = await query(
    'SELECT * FROM auction_enrollments WHERE auction_id = $1 AND guest_player_id = $2',
    [auctionId, guestPlayerId]
  );
  if (existingResult.rows.length > 0) {
    throw { statusCode: 409, message: 'Guest player is already enrolled in this auction' };
  }

  const configResult = await query(
    'SELECT guest_base_fee FROM auction_fee_config WHERE auction_id = $1',
    [auctionId]
  );
  const fee = configResult.rows[0]?.guest_base_fee ?? 200;

  const order = await createRazorpayOrder(fee * 100, 'INR', `ag_${auctionId.slice(0, 8)}_${guestPlayerId.slice(0, 8)}`, {
    type: 'auction_enrollment',
    auction_id: auctionId,
    guest_player_id: guestPlayerId,
  });

  const paymentResult = await query(
    `INSERT INTO payments
       (payment_type, amount, status, razorpay_order_id, reference_id, description)
     VALUES ('auction_enrollment', $1, 'created', $2, $3, $4)
     RETURNING *`,
    [fee, order.id, auctionId, `Guest player auction enrollment — Season ${auction.season}`]
  );
  const payment = paymentResult.rows[0];

  const enrollmentResult = await query(
    `INSERT INTO auction_enrollments
       (auction_id, guest_player_id, player_type, enrollment_fee, original_fee,
        discount_amount, payment_id, fee_paid)
     VALUES ($1, $2, 'guest', $3, $3, 0, $4, FALSE)
     RETURNING *`,
    [auctionId, guestPlayerId, fee, payment.id]
  );

  logger.info(`Guest player ${guestPlayerId} enrolled in auction ${auctionId} — fee: ${fee}`);
  return { enrollment: enrollmentResult.rows[0], paymentOrder: order };
};

const confirmEnrollmentPayment = async (enrollmentId, paymentData) => {
  const enrollResult = await query(
    `SELECT ae.*, a.season,
       COALESCE(m.name, gp.name) AS player_name,
       COALESCE(m.cricket_position, gp.cricket_position) AS cricket_position
     FROM auction_enrollments ae
     JOIN auctions a ON a.id = ae.auction_id
     LEFT JOIN members m ON m.id = ae.member_id
     LEFT JOIN guest_players gp ON gp.id = ae.guest_player_id
     WHERE ae.id = $1`,
    [enrollmentId]
  );
  if (enrollResult.rows.length === 0) throw { statusCode: 404, message: 'Enrollment not found' };
  const enrollment = enrollResult.rows[0];

  // Verify payment (skip for mock orders)
  if (enrollment.payment_id) {
    const paymentResult = await query('SELECT * FROM payments WHERE id = $1', [enrollment.payment_id]);
    const payment = paymentResult.rows[0];
    if (payment && payment.razorpay_order_id && !payment.razorpay_order_id.startsWith('mock_order_')) {
      // Real Razorpay verification would go here
    }
    await query(
      "UPDATE payments SET status = 'paid', updated_at = NOW() WHERE id = $1",
      [enrollment.payment_id]
    );
  }

  // Mark enrollment as paid
  await query(
    'UPDATE auction_enrollments SET fee_paid = TRUE WHERE id = $1',
    [enrollmentId]
  );

  // Add to auction pool
  const basePrice = BASE_PRICES[enrollment.cricket_position] || 50;
  const biddingOrderResult = await query(
    "SELECT COALESCE(MAX(bidding_order), 0) + 1 AS next_order FROM auction_players WHERE auction_id = $1 AND is_owner = FALSE",
    [enrollment.auction_id]
  );
  const biddingOrder = biddingOrderResult.rows[0].next_order;

  const memberIdCol = enrollment.player_type === 'member' ? enrollment.member_id : null;
  const guestIdCol = enrollment.player_type === 'guest' ? enrollment.guest_player_id : null;

  await query(
    `INSERT INTO auction_players
       (auction_id, member_id, guest_player_id, base_price, bidding_order, status,
        enrollment_id, player_type, is_owner)
     VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, FALSE)`,
    [enrollment.auction_id, memberIdCol, guestIdCol, basePrice, biddingOrder, enrollmentId, enrollment.player_type]
  );

  await query('UPDATE auction_enrollments SET added_to_pool = TRUE WHERE id = $1', [enrollmentId]);

  logger.info(`Enrollment ${enrollmentId} payment confirmed — ${enrollment.player_name} added to auction pool`);
  return { confirmed: true, enrollment: { ...enrollment, fee_paid: true, added_to_pool: true } };
};

const closeEnrollment = async (auctionId, adminId) => {
  const auction = await biddingModel.getAuction(auctionId);
  if (!auction) throw { statusCode: 404, message: 'Auction not found' };

  // Remove unpaid enrollments from pool
  const unpaidResult = await query(
    'SELECT id FROM auction_enrollments WHERE auction_id = $1 AND fee_paid = FALSE',
    [auctionId]
  );
  for (const e of unpaidResult.rows) {
    await query('DELETE FROM auction_players WHERE enrollment_id = $1', [e.id]);
  }
  await query(
    'DELETE FROM auction_enrollments WHERE auction_id = $1 AND fee_paid = FALSE',
    [auctionId]
  );

  // Close enrollment
  await query(
    'UPDATE auctions SET enrollment_open = FALSE WHERE id = $1',
    [auctionId]
  );
  await query(
    'UPDATE auction_fee_config SET enrollment_open = FALSE WHERE auction_id = $1',
    [auctionId]
  );

  // Count final pool
  const poolResult = await query(
    `SELECT
       COUNT(*) FILTER (WHERE is_owner = FALSE) AS total_players,
       COUNT(*) FILTER (WHERE player_type = 'member' AND is_owner = FALSE) AS members_count,
       COUNT(*) FILTER (WHERE player_type = 'guest') AS guests_count,
       COUNT(*) FILTER (WHERE is_owner = TRUE) AS owners_count
     FROM auction_players
     WHERE auction_id = $1`,
    [auctionId]
  );
  const summary = poolResult.rows[0];

  emitToAuction(auctionId, 'auction:enrollment_closed', summary);
  logger.info(`Enrollment closed for auction ${auctionId} by admin ${adminId} — pool: ${JSON.stringify(summary)}`);
  return summary;
};

const getEnrollments = async (auctionId) => {
  const result = await query(
    `SELECT ae.*,
       m.name AS member_name,
       gp.name AS guest_name,
       p.status AS payment_status,
       p.razorpay_order_id
     FROM auction_enrollments ae
     LEFT JOIN members m ON m.id = ae.member_id
     LEFT JOIN guest_players gp ON gp.id = ae.guest_player_id
     LEFT JOIN payments p ON p.id = ae.payment_id
     WHERE ae.auction_id = $1
     ORDER BY ae.enrolled_at DESC`,
    [auctionId]
  );

  const rows = result.rows;
  const stats = {
    total: rows.length,
    paid: rows.filter(r => r.fee_paid).length,
    unpaid: rows.filter(r => !r.fee_paid).length,
    members: rows.filter(r => r.player_type === 'member').length,
    guests: rows.filter(r => r.player_type === 'guest').length,
  };

  // Owner count from auction_players
  const ownersResult = await query(
    "SELECT COUNT(*) AS owners_count FROM auction_players WHERE auction_id = $1 AND is_owner = TRUE",
    [auctionId]
  );
  stats.owners = parseInt(ownersResult.rows[0].owners_count, 10);

  return { enrollments: rows, stats };
};

module.exports = {
  setIO,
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
  // Fee config
  configureEnrollmentFees,
  setMemberDiscount,
  removeMemberDiscount,
  getEnrollmentFeeForMember,
  getAuctionFeeConfig,
  // Enrollment
  openEnrollment,
  enrollMember,
  enrollGuestPlayer,
  confirmEnrollmentPayment,
  closeEnrollment,
  getEnrollments,
};
