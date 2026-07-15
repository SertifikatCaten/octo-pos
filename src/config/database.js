const { Pool } = require('pg');
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  database: process.env.DB_NAME || 'pos_saas',
  user: process.env.DB_USER_APP,
  password: process.env.DB_PASSWORD_APP,
});
module.exports = pool;