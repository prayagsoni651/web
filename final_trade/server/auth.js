const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');

// Register
router.post('/register', async (req, res) => {
    try {
        const { mobile, password, inviteCode } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const username = "User_" + Math.floor(Math.random() * 8999 + 1000);

        const [result] = await pool.query(
            "INSERT INTO users (username, mobile, password, balance) VALUES (?, ?, ?, ?)",
            [username, mobile, hashedPassword, 0]
        );

        res.json({ success: true, message: "Registered successfully" });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { mobile, password } = req.body;
        const [users] = await pool.query("SELECT * FROM users WHERE mobile = ?", [mobile]);

        if (users.length === 0) return res.status(401).json({ message: "User not found" });

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

        const token = jwt.sign({ id: user.id, isAdmin: user.is_admin }, process.env.JWT_SECRET);
        res.json({
            success: true,
            token,
            user: {
                username: user.username,
                balance: user.balance,
                isAdmin: user.is_admin,
                adminRevenue: user.admin_revenue
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
