require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');

const seed = async () => {
  console.log('Seeding database with demo data...');

  try {
    const passwordHash = await bcrypt.hash('password123', 12);

    // Insert principal
    const principalRes = await query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, email, role;
    `, ['Principal Admin', 'principal@school.com', passwordHash, 'principal']);
    console.log('principal seeded:', principalRes.rows[0].email);

    // Insert teachers
    const teacher1Res = await query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, email, role;
    `, ['Teacher One', 'teacher1@school.com', passwordHash, 'teacher']);
    console.log('teacher 1 seeded:', teacher1Res.rows[0].email);

    const teacher2Res = await query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, email, role;
    `, ['Teacher Two', 'teacher2@school.com', passwordHash, 'teacher']);
    console.log('teacher 2 seeded:', teacher2Res.rows[0].email);

    console.log('seed completed');
    console.log('\nDemo credentials:');
    console.log('  Principal: principal@school.com / password123');
    console.log('  Teacher 1: teacher1@school.com / password123');
    console.log('  Teacher 2: teacher2@school.com / password123');
    process.exit(0);
  } catch (err) {
    console.error('seed failed:', err.message);
    process.exit(1);
  }
};

seed();
