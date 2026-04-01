require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const phone = '9999999999';
  const password = 'Admin@123';
  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await pool.query('SELECT id FROM members WHERE phone = $1', [phone]);
  if (existing.rows.length > 0) {
    console.log('Admin already exists. Skipping.');
    await pool.end();
    return;
  }

  await pool.query(
    `INSERT INTO members (name, phone, password_hash, role, status, approved_at)
     VALUES ($1, $2, $3, 'admin', 'active', NOW())`,
    ['Cricket Maniac Admin', phone, passwordHash]
  );

  console.log('Admin seeded successfully.');
  console.log('  Phone:', phone);
  console.log('  Password:', password);
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
