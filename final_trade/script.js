// ==========================================================================
// STATE MANAGEMENT & API CONFIG
// ==========================================================================
const API_BASE = "http://localhost:5000/api";

let state = {
    user: {
        username: "PURUSHOTTAM DAS JOGI",
        balance: 10500.00,
        isAdmin: true, // System admin for this device
        adminRevenue: 5420.00,
        loggedIn: true
    },
    bgEffect: null,
    activeView: 'home',
    currentGame: 1, // minutes
    timer: 60,
    history: [],
    trend: [], // Results for chart
    myBets: [],
    transactions: [
        { id: "T10928", type: "Recharge", amount: 500, status: "Success", date: "2023-10-24 10:20" },
        { id: "W10929", type: "Withdraw", amount: -200, status: "Pending", date: "2023-10-24 11:45" }
    ],
    referrals: {
        total: 12,
        active: 5,
        commission: 231.50
    },
    periodId: "20231024001"
};

// ==========================================================================
// NAVIGATION & UI CONTROLS
// ==========================================================================
function updateUI() {
    document.getElementById('display-balance').innerText = `₹${state.user.balance.toFixed(2)}`;
    document.getElementById('wallet-balance').innerText = `₹${state.user.balance.toFixed(2)}`;
    document.getElementById('display-username').innerText = state.user.username;

    // Admin Info
    if (state.user.isAdmin) {
        document.getElementById('admin-indicator').classList.remove('hidden');
        document.getElementById('admin-revenue-info').classList.remove('hidden');
        document.getElementById('admin-revenue').innerText = `₹${state.user.adminRevenue.toFixed(2)}`;
    }
}

function switchView(view) {
    state.activeView = view;
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));

    // Show requested content
    if (view === 'home') document.getElementById('home-content').classList.remove('hidden');
    if (view === 'game') document.getElementById('wingo-game').classList.remove('hidden');
    if (view === 'wallet') document.getElementById('wallet-content').classList.remove('hidden');
    if (view === 'bank-card') document.getElementById('bank-card-content').classList.remove('hidden');
    if (view === 'promotions') {
        document.getElementById('promotion-content').classList.remove('hidden');
        renderPromotion();
    }
    if (view === 'account') document.getElementById('profile-content').classList.remove('hidden');

    // Update Bottom Nav
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const navIndex = { 'home': 0, 'game': 1, 'wallet': 2, 'account': 3 };
    if (navIndex[view] !== undefined) {
        document.querySelectorAll('.nav-item')[navIndex[view]].classList.add('active');
    }
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(el => el.classList.add('hidden'));

    if (tab === 'login') {
        document.querySelector('.auth-tab:nth-child(1)').classList.add('active');
        document.getElementById('login-form').classList.remove('hidden');
    } else {
        document.querySelector('.auth-tab:nth-child(2)').classList.add('active');
        document.getElementById('register-form').classList.remove('hidden');
    }
}

// ==========================================================================
// GAME LOGIC (WinGo)
// ==========================================================================
function startWinGo(min) {
    state.currentGame = min;
    state.timer = min * 60;
    switchView('game');
    document.getElementById('period-id').innerText = generatePeriodId();
}

function generatePeriodId() {
    const d = new Date();
    return d.getFullYear().toString() + (d.getMonth() + 1).toString().padStart(2, '0') + d.getDate().toString().padStart(2, '0') + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
}

function updateTimer() {
    if (state.activeView !== 'game') return;

    const minutes = Math.floor(state.timer / 60);
    const seconds = state.timer % 60;
    document.getElementById('countdown').innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    if (state.timer > 0) {
        state.timer--;
        // Betting closing indicator
        if (state.timer <= 10) {
            document.querySelector('.betting-area').style.opacity = '0.5';
            document.querySelector('.betting-area').style.pointerEvents = 'none';
        } else {
            document.querySelector('.betting-area').style.opacity = '1';
            document.querySelector('.betting-area').style.pointerEvents = 'auto';
        }
    } else {
        resolveGame();
        state.timer = state.currentGame * 60;
    }
}

function resolveGame() {
    const resultNum = Math.floor(Math.random() * 10);
    const resultColor = resultNum % 2 === 0 ? 'red' : 'green';
    const resultSize = resultNum >= 5 ? 'Big' : 'Small';

    const result = {
        period: state.periodId,
        number: resultNum,
        color: resultColor,
        size: resultSize
    };

    state.history.unshift(result);
    state.trend.push(resultNum);
    if (state.trend.length > 20) state.trend.shift();

    renderHistory();
    if (state.activeView === 'game' && state.activeGameTab === 'trend') renderTrendChart();

    state.periodId = generatePeriodId();
    document.getElementById('period-id').innerText = state.periodId;

    // Check if user won any bet (simplified)
    checkBets(resultNum, resultColor, resultSize);
}

function renderHistory() {
    const container = document.getElementById('history-list');
    container.innerHTML = state.history.slice(0, 10).map(h => `
        <div class="history-row">
            <span>${h.period}</span>
            <span class="dot ${h.color}">${h.number}</span>
            <span>${h.size}</span>
        </div>
    `).join('');
}

// ==========================================================================
// BETTING SYSTEM
// ==========================================================================
let currentBet = { type: '', value: '', amount: 100 };

function openBetting(type, value) {
    currentBet.type = type;
    currentBet.value = value;
    document.getElementById('bet-target-type').innerText = type.charAt(0).toUpperCase() + type.slice(1);
    document.getElementById('bet-target-value').innerText = value;
    document.getElementById('bet-modal').classList.remove('hidden');
}

function setBetAmount(amt) {
    currentBet.amount = amt;
    document.getElementById('bet-amount-input').value = amt;
    updateTotalBet();
}

function updateTotalBet() {
    state.currentBetAmount = parseInt(document.getElementById('bet-amount-input').value);
    document.getElementById('total-bet-display').innerText = `₹${state.currentBetAmount}`;
}

function confirmBet() {
    const amt = parseInt(document.getElementById('bet-amount-input').value);
    if (state.user.balance < amt) {
        alert("Insufficient balance!");
        return;
    }

    state.user.balance -= amt;
    state.myBets.push({
        period: state.periodId,
        type: currentBet.type,
        value: currentBet.value,
        amount: amt
    });

    updateUI();
    closeModal('bet-modal');
    alert("Bet placed successfully!");
}

function checkBets(num, color, size) {
    // Process winnings or losses
    state.myBets.forEach(bet => {
        if (bet.period === state.history[0].period) {
            let win = false;
            // Simplified win check
            if (bet.type === 'color' && bet.value === color) win = true;
            if (bet.type === 'number' && parseInt(bet.value) === num) win = true;
            if (bet.type === 'size' && bet.value === size) win = true;

            if (!win) {
                // If user loses, money goes to admin revenue
                state.user.adminRevenue += bet.amount;
                console.log(`Admin Profit: ₹${bet.amount} added.`);
            } else {
                // User wins logic (e.g. 2x for color)
                const winAmt = bet.amount * 2;
                state.user.balance += winAmt;
                state.user.adminRevenue -= winAmt; // Deduct from admin if user wins
            }
        }
    });
    updateUI();
}

// ==========================================================================
// CHART & PROMOTION RENDERERS
// ==========================================================================
function switchGameTab(tab) {
    state.activeGameTab = tab;
    document.querySelectorAll('.gt-tab').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.gt-content').forEach(el => el.classList.add('hidden'));

    event.target.classList.add('active');
    document.getElementById(`${tab}-list` || `${tab}-chart`).classList.remove('hidden');

    if (tab === 'trend') renderTrendChart();
}

function renderTrendChart() {
    const canvas = document.getElementById('chartCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.parentElement.offsetWidth;
    canvas.height = 200;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();

    const spacing = canvas.width / 10;
    state.trend.slice(-10).forEach((val, i) => {
        const x = i * spacing + 20;
        const y = canvas.height - (val * 15 + 20);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);

        ctx.fillStyle = val % 2 === 0 ? '#ef4444' : '#10b981';
        ctx.arc(x, y, 4, 0, Math.PI * 2);
    });
    ctx.stroke();
}

function renderPromotion() {
    const container = document.getElementById('promotion-content');
    container.innerHTML = `
        <div class="balance-card gold">
            <p>Direct Commission</p>
            <h2>₹${state.referrals.commission.toFixed(2)}</h2>
            <div class="referral-stats">
                <div><span>Total Subs</span><p>${state.referrals.total}</p></div>
                <div><span>Active Today</span><p>${state.referrals.active}</p></div>
            </div>
        </div>
        <div class="invite-box" style="padding: 20px; background: var(--bg-card); margin: 15px; border-radius: 18px;">
            <h3>Invite Friends</h3>
            <p style="font-size: 12px; color: var(--text-dim); margin-bottom: 15px;">Earn up to 3 tiers of commission rewards.</p>
            <div class="invite-link" style="background: #27272a; padding: 15px; border-radius: 12px; display: flex; justify-content: space-between;">
                <span id="invite-code">WINGO_7829</span>
                <button onclick="navigator.clipboard.writeText('WINGO_7829'); alert('Copied!')" style="background: var(--primary-gold); border: none; padding: 2px 10px; border-radius: 5px; font-weight: 700;">Copy</button>
            </div>
        </div>
    `;
}
function openPayment(mode) {
    document.getElementById('payment-modal').classList.remove('hidden');
    // Reset Recharge QR view
    document.getElementById('upi-qr-section').classList.add('hidden');
    document.getElementById('recharge-btn').classList.remove('hidden');
    document.getElementById('confirm-recharge-btn').classList.add('hidden');

    if (mode === 'recharge') {
        document.getElementById('payment-title').innerText = "Recharge";
        document.getElementById('recharge-form').classList.remove('hidden');
        document.getElementById('withdraw-form').classList.add('hidden');
    } else {
        document.getElementById('payment-title').innerText = "Withdraw";
        document.getElementById('recharge-form').classList.add('hidden');
        document.getElementById('withdraw-form').classList.remove('hidden');
    }
}

function showQR() {
    const amt = parseInt(document.getElementById('pay-amount-input').value);
    if (amt < 100 || isNaN(amt)) { alert("Minimum recharge is ₹100"); return; }

    document.getElementById('upi-qr-section').classList.remove('hidden');
    document.getElementById('recharge-btn').classList.add('hidden');
    document.getElementById('confirm-recharge-btn').classList.remove('hidden');

    // Update QR with amount
    const vpa = "purushottam@sbi";
    const name = "PURUSHOTTAM";
    document.getElementById('recharge-qr').src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=${vpa}%26pn=${name}%26am=${amt}`;
}

function setPayAmount(amt) {
    document.getElementById('pay-amount-input').value = amt;
}

function processPayment() {
    const amt = parseInt(document.getElementById('pay-amount-input').value);
    const ref = document.getElementById('pay-ref-input').value;

    if (ref.length < 10) { alert("Please enter a valid Transaction ID"); return; }

    state.user.balance += amt;
    state.transactions.unshift({
        id: "T" + Math.floor(Math.random() * 100000),
        type: "Recharge",
        amount: amt,
        status: "Success",
        date: new Date().toISOString().slice(0, 16).replace('T', ' ')
    });

    updateUI();
    renderTransactions();
    closeModal('payment-modal');
    alert(`₹${amt} added to your wallet! Your request is being verified.`);
}

function processWithdraw() {
    const amt = parseInt(document.getElementById('withdraw-amount-input').value);
    if (amt > state.user.balance) { alert("Insufficient balance!"); return; }
    if (amt < 110) { alert("Minimum withdrawal is ₹110"); return; }

    state.user.balance -= amt;
    state.transactions.unshift({
        id: "W" + Math.floor(Math.random() * 100000),
        type: "Withdraw",
        amount: -amt,
        status: "Pending",
        date: new Date().toISOString().slice(0, 16).replace('T', ' ')
    });

    updateUI();
    renderTransactions();
    closeModal('payment-modal');
    alert("Withdrawal request sent! It will be processed to your linked Bank Card.");
}

function renderTransactions() {
    const container = document.getElementById('txn-list');
    if (!container) return;
    container.innerHTML = state.transactions.map(t => `
        <div class="txn-item" style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #27272a;">
            <div>
                <p style="font-weight: 700; color: ${t.amount > 0 ? 'var(--green)' : 'var(--red)'}">${t.type}</p>
                <p style="font-size: 10px; color: var(--text-dim);">${t.date}</p>
            </div>
            <div style="text-align: right;">
                <p style="font-weight: 700;">${t.amount > 0 ? '+' : ''}${t.amount}</p>
                <p style="font-size: 10px; color: ${t.status === 'Success' ? 'var(--green)' : 'var(--primary-gold)'};">${t.status}</p>
            </div>
        </div>
    `).join('');
}

// ==========================================================================
// UTILS
// ==========================================================================
function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
}

function logout() {
    location.reload();
}

// ==========================================================================
// API INTEGRATION (BRIDGE)
// ==========================================================================
async function apiPost(endpoint, data) {
    try {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: JSON.stringify(data)
        });
        return await res.json();
    } catch (e) { console.error("API Error:", e); return { success: false, message: "Server unreachable" }; }
}

async function syncWithServer() {
    try {
        const res = await fetch(`${API_BASE}/game/status`);
        const data = await res.json();
        state.periodId = data.period;
        state.timer = data.timer;
        document.getElementById('period-id').innerText = state.periodId;
    } catch (e) { /* Fallback to local timer if server down */ }
}

// Updated Auth Logic for API
document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mobile = e.target[0].value;
    const password = e.target[1].value;
    const res = await apiPost('/auth/login', { mobile, password });
    if (res.success) {
        localStorage.setItem('token', res.token);
        state.user = { ...res.user, loggedIn: true };
        document.getElementById('auth-screen').classList.add('hidden');
        updateUI();
    } else alert(res.message);
});

// Update confirmed bets to hit API
async function confirmBet() {
    const amt = parseInt(document.getElementById('bet-amount-input').value);
    if (state.user.balance < amt) { alert("Insufficient balance!"); return; }

    const res = await apiPost('/game/bet', { userId: 1, type: currentBet.type, value: currentBet.value, amount: amt });
    if (res.success) {
        state.user.balance -= amt;
        state.myBets.push({ period: state.periodId, type: currentBet.type, value: currentBet.value, amount: amt });
        updateUI();
        closeModal('bet-modal');
        alert("Bet placed on server!");
    } else alert("Failed to place bet on server");
}

// Initialize
window.onload = () => {
    // Simulate Loading
    let progress = 0;
    const interval = setInterval(() => {
        progress += 5;
        document.getElementById('loadProgress').style.width = progress + '%';
        if (progress >= 100) {
            clearInterval(interval);
            document.getElementById('preloader').style.opacity = '0';
            setTimeout(() => {
                document.getElementById('preloader').classList.add('hidden');
                syncWithServer();
                setInterval(syncWithServer, 5000); // Periodically sync with server
                setVanta('net'); // Initial background
            }, 500);
        }
    }, 50);

    setInterval(updateTimer, 1000);
    updateUI();
    renderTransactions();
};

// ==========================================================================
// LIVE BACKGROUNDS (VANTA.JS)
// ==========================================================================
function openBgSettings() {
    document.getElementById('bg-modal').classList.remove('hidden');
}

function setVanta(type) {
    if (state.bgEffect) state.bgEffect.destroy();

    if (type === 'none') {
        state.bgEffect = null;
        closeModal('bg-modal');
        return;
    }

    const config = {
        el: "#vanta-bg",
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.00,
        minWidth: 200.00,
        scale: 1.00,
        scaleMobile: 1.00,
        color: 0xfbbf24,
        backgroundColor: 0x09090b
    };

    if (type === 'net') {
        state.bgEffect = VANTA.NET({
            ...config,
            points: 10.00,
            maxDistance: 20.00,
            spacing: 15.00
        });
    } else if (type === 'waves') {
        state.bgEffect = VANTA.WAVES({
            ...config,
            color: 0x1e1b4b,
            shininess: 30.00,
            waveHeight: 15.00,
            waveSpeed: 0.50
        });
    } else if (type === 'dots') {
        state.bgEffect = VANTA.DOTS({
            ...config,
            color: 0xfbbf24,
            color2: 0x94a3b8,
            size: 3.00,
            spacing: 35.00
        });
    }

    closeModal('bg-modal');
}
