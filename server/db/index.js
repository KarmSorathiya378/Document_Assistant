import pkg from 'pg';
import pool from './db/index.js';
const { Pool } = pkg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

pool.query('SELECT NOW()', (err, res) => {
    if (err) console.error('❌ DB connection failed:', err);
    else console.log('✅ DB connected:', res.rows[0]);
});
export default pool;