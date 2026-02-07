const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'wingo_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Initialize Tables
async function initDB() {
    try {
        const conn = await pool.getConnection();
        console.log("Connected to MySQL Database");

        await conn.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                mobile VARCHAR(15) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                balance DECIMAL(15, 2) DEFAULT 0.00,
                admin_revenue DECIMAL(15, 2) DEFAULT 0.00,
                is_admin BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await conn.query(`
            CREATE TABLE IF NOT EXISTS bets (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT,
                period VARCHAR(20),
                type ENUM('color', 'number', 'size'),
                value VARCHAR(10),
                amount DECIMAL(15, 2),
                status ENUM('pending', 'win', 'loss') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )
        `);

        await conn.query(`
            CREATE TABLE IF NOT EXISTS game_history (
                period VARCHAR(20) PRIMARY KEY,
                number INT,
                color VARCHAR(10),
                size VARCHAR(10),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        conn.release();
    } catch (err) {
        console.error("DB Initialization Error:", err.message);
    }
}

initDB();

module.exports = pool;
