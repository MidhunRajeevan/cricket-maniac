require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  // Get admin member
  const adminResult = await pool.query(`SELECT id FROM members WHERE phone = '9999999999'`);
  if (adminResult.rows.length === 0) {
    console.log('Admin member not found. Run 001_admin_seed.js first.');
    await pool.end();
    return;
  }
  const adminId = adminResult.rows[0].id;

  // Get Team Alpha
  const teamResult = await pool.query(`SELECT id FROM teams WHERE short_name = 'ALPHA'`);
  if (teamResult.rows.length === 0) {
    console.log('Team Alpha not found. Run migrations first.');
    await pool.end();
    return;
  }
  const teamId = teamResult.rows[0].id;

  // Assign admin as owner of Team Alpha
  await pool.query(`UPDATE teams SET owner_id = $1, updated_at = NOW() WHERE id = $2`, [adminId, teamId]);
  await pool.query(`UPDATE members SET role = 'owner', current_team_id = $1, updated_at = NOW() WHERE id = $2`, [teamId, adminId]);

  // Add to team_members
  await pool.query(`
    INSERT INTO team_members (team_id, member_id, season, bid_price, is_owner)
    VALUES ($1, $2, '2024-25', 0, TRUE)
    ON CONFLICT (member_id, season) DO UPDATE SET team_id = $1, is_owner = TRUE
  `, [teamId, adminId]);

  console.log(`Admin (${adminId}) assigned as owner of Team Alpha (${teamId})`);
  await pool.end();
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
