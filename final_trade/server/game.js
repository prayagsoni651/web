const express = require('express');
const router = express.Router();
const pool = require('./db');

let gameState = {
    period: "20231024001",
    timer: 60,
    history: []
};

// Timer Logic
setInterval(async () => {
    if (gameState.timer > 0) {
        gameState.timer--;
    } else {
        // Resolve Game
        const num = Math.floor(Math.random() * 10);
        const color = num % 2 === 0 ? 'red' : 'green';
        const size = num >= 5 ? 'Big' : 'Small';

        const newPeriod = "P" + Date.now();

        try {
            await pool.query(
                "INSERT INTO game_history (period, number, color, size) VALUES (?, ?, ?, ?)",
                [gameState.period, num, color, size]
            );

            // Check all users' bets for this period and update balances
            const [bets] = await pool.query("SELECT * FROM bets WHERE period = ? AND status = 'pending'", [gameState.period]);
            for (let bet of bets) {
                let win = false;
                if (bet.type === 'color' && bet.value === color) win = true;
                if (bet.type === 'number' && parseInt(bet.value) === num) win = true;
                if (bet.type === 'size' && bet.value === size) win = true;

                if (win) {
                    const multiplier = bet.type === 'number' ? 9 : 2;
                    const winAmt = bet.amount * multiplier;
                    await pool.query("UPDATE users SET balance = balance + ? WHERE id = ?", [winAmt, bet.user_id]);
                    await pool.query("UPDATE bets SET status = 'win' WHERE id = ?", [bet.id]);
                } else {
                    // Admin Revenue logic
                    await pool.query("UPDATE users SET admin_revenue = admin_revenue + ? WHERE is_admin = 1", [bet.amount]);
                    await pool.query("UPDATE bets SET status = 'loss' WHERE id = ?", [bet.id]);
                }
            }
        } catch (err) {
            console.error("Game Resolution Error:", err.message);
        }

        gameState.period = newPeriod;
        gameState.timer = 60;
    }
}, 1000);

// Endpoints
router.get('/status', (req, res) => {
    res.json(gameState);
});

router.post('/bet', async (req, res) => {
    // Auth check would be here
    const { userId, type, value, amount } = req.body;
    try {
        await pool.query(
            "INSERT INTO bets (user_id, period, type, value, amount) VALUES (?, ?, ?, ?, ?)",
            [userId, gameState.period, type, value, amount]
        );
        await pool.query("UPDATE users SET balance = balance - ? WHERE id = ?", [amount, userId]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
