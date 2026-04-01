const { query } = require('../../shared/config/database');

const createAuction = async (season, createdBy) => {
  const result = await query(`
    INSERT INTO auctions (season, status, created_by)
    VALUES ($1, 'pending', $2)
    RETURNING *
  `, [season, createdBy]);
  return result.rows[0];
};

const getAuction = async (auctionId) => {
  const result = await query('SELECT * FROM auctions WHERE id = $1', [auctionId]);
  return result.rows[0] || null;
};

const getActiveAuction = async () => {
  const result = await query(`
    SELECT * FROM auctions WHERE status IN ('active', 'paused', 'pending')
    ORDER BY created_at DESC LIMIT 1
  `);
  return result.rows[0] || null;
};

const updateAuctionStatus = async (auctionId, status, extra = {}) => {
  const values = [status];
  let idx = 2;

  // Build the SET clause based on extra fields
  let setClause = 'status = $1';
  if (status === 'active' && !extra.started_at_set) {
    setClause += ', started_at = NOW()';
  }
  if (status === 'completed') {
    setClause += ', completed_at = NOW()';
  }

  values.push(auctionId);
  const result = await query(`
    UPDATE auctions SET ${setClause} WHERE id = $${idx} RETURNING *
  `, values);
  return result.rows[0];
};

const addPlayerToAuction = async (auctionId, memberId, basePrice, order) => {
  const result = await query(`
    INSERT INTO auction_players (auction_id, member_id, base_price, bidding_order, status)
    VALUES ($1, $2, $3, $4, 'pending')
    RETURNING *
  `, [auctionId, memberId, basePrice, order]);
  return result.rows[0];
};

const getAuctionPlayers = async (auctionId) => {
  const result = await query(`
    SELECT
      ap.*,
      m.name, m.phone, m.cricket_position, m.batting_style, m.bowling_style,
      m.jersey_number, m.photo_url,
      t.name AS team_name, t.short_name AS team_short_name, t.color AS team_color
    FROM auction_players ap
    JOIN members m ON m.id = ap.member_id
    LEFT JOIN teams t ON t.id = ap.sold_to_team
    WHERE ap.auction_id = $1
    ORDER BY ap.bidding_order ASC
  `, [auctionId]);
  return result.rows;
};

const getNextPlayer = async (auctionId) => {
  const result = await query(`
    SELECT
      ap.*,
      m.name, m.phone, m.cricket_position, m.batting_style, m.bowling_style,
      m.jersey_number, m.photo_url
    FROM auction_players ap
    JOIN members m ON m.id = ap.member_id
    WHERE ap.auction_id = $1 AND ap.status = 'pending'
    ORDER BY ap.bidding_order ASC LIMIT 1
  `, [auctionId]);
  return result.rows[0] || null;
};

const getCurrentPlayer = async (auctionId) => {
  const result = await query(`
    SELECT
      ap.*,
      m.name, m.phone, m.cricket_position, m.batting_style, m.bowling_style,
      m.jersey_number, m.photo_url
    FROM auction_players ap
    JOIN members m ON m.id = ap.member_id
    WHERE ap.auction_id = $1 AND ap.status = 'active'
    LIMIT 1
  `, [auctionId]);
  return result.rows[0] || null;
};

const setPlayerStatus = async (auctionPlayerId, status) => {
  const result = await query(`
    UPDATE auction_players SET status = $1 WHERE id = $2 RETURNING *
  `, [status, auctionPlayerId]);
  return result.rows[0];
};

const placeBid = async (auctionId, auctionPlayerId, teamId, bidderId, amount) => {
  // Mark all previous bids for this player as not winning
  await query(`
    UPDATE bids SET is_winning = FALSE WHERE auction_player_id = $1
  `, [auctionPlayerId]);

  const result = await query(`
    INSERT INTO bids (auction_id, auction_player_id, team_id, bidder_id, amount, is_winning)
    VALUES ($1, $2, $3, $4, $5, TRUE)
    RETURNING *
  `, [auctionId, auctionPlayerId, teamId, bidderId, amount]);
  return result.rows[0];
};

const getWinningBid = async (auctionPlayerId) => {
  const result = await query(`
    SELECT b.*, t.name AS team_name, t.short_name, t.color,
           m.name AS bidder_name
    FROM bids b
    JOIN teams t ON t.id = b.team_id
    JOIN members m ON m.id = b.bidder_id
    WHERE b.auction_player_id = $1 AND b.is_winning = TRUE
    LIMIT 1
  `, [auctionPlayerId]);
  return result.rows[0] || null;
};

const getAllBids = async (auctionPlayerId) => {
  const result = await query(`
    SELECT b.*, t.name AS team_name, t.color,
           m.name AS bidder_name
    FROM bids b
    JOIN teams t ON t.id = b.team_id
    JOIN members m ON m.id = b.bidder_id
    WHERE b.auction_player_id = $1
    ORDER BY b.amount DESC
  `, [auctionPlayerId]);
  return result.rows;
};

const markPlayerSold = async (auctionPlayerId, teamId, price) => {
  const result = await query(`
    UPDATE auction_players SET status = 'sold', sold_to_team = $1, sold_price = $2
    WHERE id = $3 RETURNING *
  `, [teamId, price, auctionPlayerId]);
  return result.rows[0];
};

const markPlayerUnsold = async (auctionPlayerId) => {
  const result = await query(`
    UPDATE auction_players SET status = 'unsold'
    WHERE id = $1 RETURNING *
  `, [auctionPlayerId]);
  return result.rows[0];
};

const getBidHistory = async (auctionId) => {
  const result = await query(`
    SELECT
      ap.id AS auction_player_id,
      ap.status AS player_status,
      ap.base_price,
      ap.sold_price,
      ap.bidding_order,
      m.id AS member_id,
      m.name AS member_name,
      m.cricket_position,
      t.name AS sold_to_team_name,
      t.color AS sold_to_team_color,
      (
        SELECT json_agg(
          json_build_object(
            'id', b.id,
            'amount', b.amount,
            'is_winning', b.is_winning,
            'team_name', bt.name,
            'team_color', bt.color,
            'bidder_name', bm.name,
            'created_at', b.created_at
          ) ORDER BY b.amount DESC
        )
        FROM bids b
        JOIN teams bt ON bt.id = b.team_id
        JOIN members bm ON bm.id = b.bidder_id
        WHERE b.auction_player_id = ap.id
      ) AS bids
    FROM auction_players ap
    JOIN members m ON m.id = ap.member_id
    LEFT JOIN teams t ON t.id = ap.sold_to_team
    WHERE ap.auction_id = $1
    ORDER BY ap.bidding_order ASC
  `, [auctionId]);
  return result.rows;
};

module.exports = {
  createAuction,
  getAuction,
  getActiveAuction,
  updateAuctionStatus,
  addPlayerToAuction,
  getAuctionPlayers,
  getNextPlayer,
  getCurrentPlayer,
  setPlayerStatus,
  placeBid,
  getWinningBid,
  getAllBids,
  markPlayerSold,
  markPlayerUnsold,
  getBidHistory,
};
