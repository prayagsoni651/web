const express = require('express');
const router = express.Router();
const pool = require('./db');

// Recharge Request
router.post('/recharge', async (req, res) => {
    const { userId, amount, txnId } = req.body;
    try {
        // In a real app, you'd verify txnId with a payment gateway here
        await pool.query("UPDATE users SET balance = balance + ? WHERE id = ?", [amount, userId]);
        res.json({ success: true, message: "Recharge successful" });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Withdraw Request
router.post('/withdraw', async (req, res) => {
    const { userId, amount } = req.body;
    try {
        const [users] = await pool.query("SELECT balance FROM users WHERE id = ?", [userId]);
        if (users[0].balance < amount) return res.status(400).json({ message: "Insufficient balance" });

        await pool.query("UPDATE users SET balance = balance - ?, admin_revenue = admin_revenue + ? WHERE id = ?", [amount, amount * 0.03, userId]);
        res.json({ success: true, message: "Withdrawal request pending" });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
