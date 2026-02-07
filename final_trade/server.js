const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// Routes
app.use('/api/auth', require('./server/auth'));
app.use('/api/game', require('./server/game'));
app.use('/api/payment', require('./server/payment'));

app.get('*', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

app.listen(PORT, () => {
    console.log(`
🚀 WinGo Server Started!
-------------------------
Port: ${PORT}
URL:  http://localhost:${PORT}
-------------------------
`);
});
