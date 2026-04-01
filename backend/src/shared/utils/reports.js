const { query } = require('../config/database');

const getDashboardStats = async () => {
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [members, finances, matches, teams, tournaments, events] = await Promise.all([
    // Members
    query(`
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status = 'active') AS active,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending,
        COUNT(*) FILTER (WHERE created_at >= $1) AS new_this_month
      FROM members
    `, [firstOfMonth]),

    // Finances — separated to avoid FULL OUTER JOIN issues
    (async () => {
      const [collected_month, collected_year, pending_dues, charity_total] = await Promise.all([
        query(`SELECT COALESCE(SUM(amount), 0) AS val FROM payments WHERE status = 'paid' AND paid_at >= $1`, [firstOfMonth]),
        query(`SELECT COALESCE(SUM(amount), 0) AS val FROM payments WHERE status = 'paid' AND EXTRACT(YEAR FROM paid_at) = $1`, [now.getFullYear()]),
        query(`SELECT COALESCE(SUM(amount), 0) AS amount, COUNT(id) AS cnt FROM dues WHERE status IN ('pending','overdue')`),
        query(`SELECT COALESCE(SUM(collected_amount), 0) AS val FROM charity_causes`),
      ]);
      return {
        rows: [{
          total_collected_this_month: collected_month.rows[0].val,
          total_collected_this_year: collected_year.rows[0].val,
          pending_dues_amount: pending_dues.rows[0].amount,
          pending_dues_count: pending_dues.rows[0].cnt,
          charity_raised_total: charity_total.rows[0].val,
        }]
      };
    })(),

    // Matches
    query(`
      SELECT
        COUNT(*) AS total_matches,
        COUNT(*) FILTER (WHERE status = 'scheduled') AS upcoming_count,
        COUNT(*) FILTER (WHERE status = 'completed' AND updated_at >= $1) AS completed_this_month
      FROM matches
    `, [firstOfMonth]),

    // Teams
    query(`
      SELECT t.id, t.name AS team_name,
        COUNT(DISTINCT tm.id) AS member_count,
        COUNT(DISTINCT m.id) FILTER (WHERE m.winner_team_id = t.id) AS wins
      FROM teams t
      LEFT JOIN team_members tm ON tm.team_id = t.id AND tm.season = '2024-25'
      LEFT JOIN matches m ON m.winner_team_id = t.id
      GROUP BY t.id, t.name
      ORDER BY t.name
    `),

    // Tournaments
    query(`
      SELECT
        COUNT(*) FILTER (WHERE status IN ('registration_open','ongoing')) AS active_count,
        (SELECT COUNT(*) FROM tournament_teams WHERE registration_status = 'approved') AS total_registered_teams
      FROM tournaments
    `),

    // Events
    query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'upcoming') AS upcoming_count,
        (SELECT COUNT(*) FROM event_rsvp WHERE created_at >= $1) AS total_rsvps_this_month
      FROM events
    `, [firstOfMonth]),
  ]);

  return {
    members: members.rows[0],
    finances: finances.rows[0],
    matches: matches.rows[0],
    teams: teams.rows,
    tournaments: tournaments.rows[0],
    events: events.rows[0],
  };
};

const getMemberReport = async (filters = {}) => {
  const conditions = ['1=1'];
  const params = [];
  let idx = 1;
  if (filters.status) { conditions.push(`m.status = $${idx++}`); params.push(filters.status); }
  if (filters.role) { conditions.push(`m.role = $${idx++}`); params.push(filters.role); }
  if (filters.has_pending_dues === 'true') {
    conditions.push(`EXISTS (SELECT 1 FROM dues d WHERE d.member_id = m.id AND d.status IN ('pending','overdue'))`);
  }
  const where = conditions.join(' AND ');
  const result = await query(`
    SELECT
      m.id, m.name, m.phone, m.email, m.role, m.status, m.cricket_position,
      m.joined_at, m.approved_at,
      COUNT(DISTINCT pms.match_id) AS matches_played,
      COALESCE(SUM(DISTINCT CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0) AS total_paid,
      COUNT(DISTINCT d.id) FILTER (WHERE d.status IN ('pending','overdue')) AS pending_dues_count,
      COALESCE(SUM(DISTINCT CASE WHEN cc.member_id = m.id THEN cc.amount ELSE 0 END), 0) AS charity_contributed
    FROM members m
    LEFT JOIN player_match_stats pms ON pms.member_id = m.id
    LEFT JOIN payments p ON p.member_id = m.id
    LEFT JOIN dues d ON d.member_id = m.id
    LEFT JOIN charity_contributions cc ON cc.member_id = m.id
    WHERE ${where}
    GROUP BY m.id, m.name, m.phone, m.email, m.role, m.status, m.cricket_position, m.joined_at, m.approved_at
    ORDER BY m.name
  `, params);
  return result.rows;
};

const getFinancialReport = async (month, year) => {
  const monthNames = { January:1, February:2, March:3, April:4, May:5, June:6,
                       July:7, August:8, September:9, October:10, November:11, December:12 };
  const monthNum = monthNames[month] || parseInt(month);
  const yearNum = parseInt(year) || new Date().getFullYear();

  const [dues, byType, memberBreakdown, charity] = await Promise.all([
    // Monthly dues breakdown
    query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,
        COUNT(*) FILTER (WHERE status IN ('pending','overdue')) AS pending_count,
        COUNT(*) FILTER (WHERE status = 'waived') AS waived_count,
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS collected,
        COALESCE(SUM(amount) FILTER (WHERE status IN ('pending','overdue')), 0) AS pending_amount
      FROM dues WHERE month = $1 AND year = $2
    `, [month, yearNum]),

    // Payment breakdown by type
    query(`
      SELECT payment_type,
        COUNT(*) AS count,
        COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS collected
      FROM payments
      WHERE EXTRACT(MONTH FROM created_at) = $1
        AND EXTRACT(YEAR FROM created_at) = $2
      GROUP BY payment_type
    `, [monthNum, yearNum]),

    // Top 10 members by payment
    query(`
      SELECT m.name, m.phone,
        COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'paid'), 0) AS paid,
        COALESCE(SUM(d.amount) FILTER (WHERE d.status IN ('pending','overdue')), 0) AS owed
      FROM members m
      LEFT JOIN payments p ON p.member_id = m.id
        AND EXTRACT(MONTH FROM p.created_at) = $1
        AND EXTRACT(YEAR FROM p.created_at) = $2
      LEFT JOIN dues d ON d.member_id = m.id AND d.month = $3 AND d.year = $4
      WHERE m.status = 'active'
      GROUP BY m.id, m.name, m.phone
      ORDER BY paid DESC
      LIMIT 10
    `, [monthNum, yearNum, month, yearNum]),

    // Charity for this month
    query(`
      SELECT COALESCE(SUM(amount), 0) AS charity_collected
      FROM charity_contributions
      WHERE EXTRACT(MONTH FROM contributed_at) = $1
        AND EXTRACT(YEAR FROM contributed_at) = $2
    `, [monthNum, yearNum]),
  ]);

  const totalCollected = byType.rows.reduce((sum, r) => sum + parseInt(r.collected), 0);

  return {
    period: { month, year: yearNum },
    dues: dues.rows[0],
    byType: byType.rows,
    memberBreakdown: memberBreakdown.rows,
    charity: charity.rows[0],
    grandTotal: totalCollected,
  };
};

const getMatchReport = async (season = '2024-25') => {
  const [matches, teamStats, topBatters, topBowlers, momWinners] = await Promise.all([
    query(`
      SELECT m.id, m.title, m.status, m.format, m.scheduled_at,
        ta.name AS team_a_name, tb.name AS team_b_name,
        wt.name AS winner_name,
        m.team_a_score, m.team_b_score
      FROM matches m
      LEFT JOIN teams ta ON ta.id = m.team_a_id
      LEFT JOIN teams tb ON tb.id = m.team_b_id
      LEFT JOIN teams wt ON wt.id = m.winner_team_id
      ORDER BY m.scheduled_at DESC
    `),

    // Team win/loss
    query(`
      SELECT t.name,
        COUNT(DISTINCT m.id) FILTER (WHERE m.winner_team_id = t.id) AS wins,
        COUNT(DISTINCT m.id) FILTER (WHERE (m.team_a_id = t.id OR m.team_b_id = t.id) AND m.winner_team_id != t.id AND m.status = 'completed') AS losses,
        COUNT(DISTINCT m.id) FILTER (WHERE m.team_a_id = t.id OR m.team_b_id = t.id) AS played
      FROM teams t
      LEFT JOIN matches m ON m.team_a_id = t.id OR m.team_b_id = t.id
      GROUP BY t.id, t.name
      ORDER BY wins DESC
    `),

    // Top batters
    query(`
      SELECT m.name, SUM(pms.runs_scored) AS total_runs,
        MAX(pms.runs_scored) AS best_score,
        COUNT(pms.match_id) AS innings
      FROM player_match_stats pms
      JOIN members m ON m.id = pms.member_id
      GROUP BY m.id, m.name
      ORDER BY total_runs DESC
      LIMIT 5
    `),

    // Top bowlers
    query(`
      SELECT m.name, SUM(pms.wickets_taken) AS total_wickets,
        SUM(pms.runs_conceded) AS runs_conceded,
        COUNT(pms.match_id) AS matches
      FROM player_match_stats pms
      JOIN members m ON m.id = pms.member_id
      GROUP BY m.id, m.name
      ORDER BY total_wickets DESC
      LIMIT 5
    `),

    // MoM winners
    query(`
      SELECT m.name, COUNT(*) AS mom_count
      FROM matches mt
      JOIN members m ON m.id = mt.man_of_match_id
      WHERE mt.man_of_match_id IS NOT NULL
      GROUP BY m.id, m.name
      ORDER BY mom_count DESC
      LIMIT 5
    `),
  ]);

  return {
    matches: matches.rows,
    teamStats: teamStats.rows,
    topBatters: topBatters.rows,
    topBowlers: topBowlers.rows,
    momWinners: momWinners.rows,
  };
};

const getCharityReport = async () => {
  const [causes, topContributors, monthly] = await Promise.all([
    query(`
      SELECT id, title, status, target_amount, collected_amount,
        CASE WHEN target_amount > 0
          THEN ROUND((collected_amount::numeric / target_amount) * 100, 1)
          ELSE NULL
        END AS progress_percent,
        start_date, completed_at
      FROM charity_causes
      ORDER BY created_at DESC
    `),

    query(`
      SELECT
        CASE WHEN cc.is_anonymous THEN 'Anonymous' ELSE m.name END AS name,
        SUM(cc.amount) AS total_contributed,
        COUNT(*) AS contribution_count
      FROM charity_contributions cc
      JOIN members m ON m.id = cc.member_id
      GROUP BY cc.is_anonymous, m.name, m.id
      ORDER BY total_contributed DESC
      LIMIT 10
    `),

    query(`
      SELECT
        TO_CHAR(contributed_at, 'Mon YYYY') AS month,
        SUM(amount) AS collected,
        COUNT(*) AS contribution_count
      FROM charity_contributions
      GROUP BY TO_CHAR(contributed_at, 'Mon YYYY'), EXTRACT(YEAR FROM contributed_at), EXTRACT(MONTH FROM contributed_at)
      ORDER BY EXTRACT(YEAR FROM contributed_at) DESC, EXTRACT(MONTH FROM contributed_at) DESC
      LIMIT 12
    `),
  ]);

  const totalRaised = causes.rows.reduce((sum, c) => sum + (c.collected_amount || 0), 0);

  return {
    causes: causes.rows,
    totalRaised,
    topContributors: topContributors.rows,
    monthlyTrend: monthly.rows,
  };
};

module.exports = { getDashboardStats, getMemberReport, getFinancialReport, getMatchReport, getCharityReport };
