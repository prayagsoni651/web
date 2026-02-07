/**
 * WinGo Game Logic
 * Handles Timer, Period Generation, Betting, and Results
 * Supports Multi-Timeframes: 1min, 3min, 5min, 10min
 */

class WingoGame {
    constructor() {
        this.balance = 1000.00;
        this.activeTimeframe = 1; // Default 1 min

        // State for each timeframe
        this.state = {
            1: { history: [], bets: [], period: null },
            3: { history: [], bets: [], period: null },
            5: { history: [], bets: [], period: null },
            10: { history: [], bets: [], period: null }
        };

        this.modalState = {
            isOpen: false,
            betType: null, // 'green', 'violet', 'red', 'big', 'small', 0-9
            amount: 1,
            multiplier: 1,
            qty: 1
        };

        this.colors = {
            green: [1, 3, 7, 9, 5],
            red: [2, 4, 6, 8, 0],
            violet: [0, 5]
        };

        this.init();
    }

    init() {
        // Initialize all timeframes
        [1, 3, 5, 10].forEach(tf => {
            this.generateMockHistory(tf);
            this.updatePeriodID(new Date(), tf);
        });

        this.startEngine();
        this.updateUI();
        this.renderAll();
    }

    // --- Engine ---

    startEngine() {
        setInterval(() => {
            const now = new Date();
            const totalSeconds = Math.floor(now.getTime() / 1000);

            // Loop through all timeframes to check status
            [1, 3, 5, 10].forEach(tf => {
                const periodSeconds = tf * 60;
                const remaining = periodSeconds - (totalSeconds % periodSeconds);

                // Update Period ID if we just reset (mostly for display sync)
                this.updatePeriodID(now, tf);

                // If this is the active timeframe, update UI
                if (tf === this.activeTimeframe) {
                    this.updateTimerUI(remaining);

                    // Tick Sound logic
                    if (remaining <= 5 && remaining > 0) {
                        if (window.audioController) window.audioController.play('tick');
                        document.querySelector('.timer-display').classList.add('urgent');
                    } else if (remaining > 5) {
                        document.querySelector('.timer-display').classList.remove('urgent');
                    }
                }

                // Check for Resolution (End of Period)
                // We resolve when remaining == periodSeconds (just rolled over) or 0 (about to)
                // Actually safer to check if Current Calculated Period > Stored Period
                // But simplified: 
                if (remaining === periodSeconds || remaining === 0) {
                    // We need to resolve the PREVIOUS period
                    // For simplicity in this mock, we trigger resolution if we haven't already for this ID
                    this.resolvePeriod(tf);
                }
            });

        }, 1000);
    }

    // --- ID & Timer ---

    updatePeriodID(date, tf) {
        const totalMinutes = date.getHours() * 60 + date.getMinutes();
        const periodIndex = Math.floor(totalMinutes / tf);

        // Form: YYYYMMDD + Index
        // Mocking a long ID:
        const totalPeriods = Math.floor(date.getTime() / 1000 / (tf * 60));
        this.state[tf].period = totalPeriods.toString();

        if (tf === this.activeTimeframe) {
            document.getElementById('current-period').textContent = this.state[tf].period;
        }
    }

    updateTimerUI(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        document.getElementById('timer-m1').textContent = Math.floor(m / 10);
        document.getElementById('timer-m0').textContent = m % 10;
        document.getElementById('timer-s1').textContent = Math.floor(s / 10);
        document.getElementById('timer-s0').textContent = s % 10;
    }

    // --- Game Logic ---

    resolvePeriod(tf) {
        // ID of the period that JUST finished is Current - 1
        const finishedPeriod = (BigInt(this.state[tf].period) - 1n).toString();

        // Check if already resolved
        if (this.state[tf].history.some(h => h.period === finishedPeriod)) return;

        // Generate Result
        const resultNumber = Math.floor(Math.random() * 10);
        const isBig = resultNumber >= 5;
        const color = this.determineColor(resultNumber);

        const result = {
            period: finishedPeriod,
            number: resultNumber,
            bigSmall: isBig ? 'Big' : 'Small',
            color: color
        };

        // Update History
        this.state[tf].history.unshift(result);
        if (this.state[tf].history.length > 20) this.state[tf].history.pop();

        // If active, render
        if (tf === this.activeTimeframe) {
            this.renderAll();
        }

        // Check Bets
        this.checkBets(tf, result);
    }

    determineColor(num) {
        if (num === 0) return ['violet', 'red'];
        if (num === 5) return ['violet', 'green'];
        if ([1, 3, 7, 9].includes(num)) return ['green'];
        return ['red'];
    }

    checkBets(tf, result) {
        this.state[tf].bets.forEach(bet => {
            if (bet.period === result.period && bet.status === 'pending') {
                let win = false;
                let multiplier = 0;

                // Bet Logic
                if (['green', 'red', 'violet'].includes(bet.type)) {
                    if (result.color.includes(bet.type)) {
                        win = true;
                        multiplier = bet.type === 'violet' ? 4.5 : 2;
                        if (result.color.length === 2 && bet.type !== 'violet') multiplier = 1.5;
                    }
                } else if (Number.isInteger(bet.type)) {
                    if (bet.type === result.number) { win = true; multiplier = 9; }
                } else if (['big', 'small'].includes(bet.type)) {
                    if (bet.type.toLowerCase() === result.bigSmall.toLowerCase()) { win = true; multiplier = 2; }
                }

                bet.status = win ? 'win' : 'lose';
                bet.result = win ? bet.amount * multiplier : -bet.amount;

                if (win) {
                    this.balance += bet.result;
                    if (window.audioController) window.audioController.play('win');
                } else {
                    if (window.audioController) window.audioController.play('lose');
                }

                // If this happened in the active view, show popup
                if (tf === this.activeTimeframe) {
                    this.showResultPopup(bet, win, bet.result);
                }
            }
        });

        if (tf === this.activeTimeframe) {
            this.renderAll();
            this.updateUI();
        }
    }

    setActiveTimeframe(tf) {
        this.activeTimeframe = parseInt(tf);
        this.activeTimeframe = [1, 3, 5, 10].includes(this.activeTimeframe) ? this.activeTimeframe : 1;

        // Immediate UI update
        document.getElementById('current-period').textContent = this.state[this.activeTimeframe].period;
        this.renderAll();
        // Timer will update on next tick
    }

    // --- Mock Data ---

    generateMockHistory(tf) {
        // Current ID is start point
        // But we don't have it yet if init. Calculate mock ID.
        const now = new Date();
        const startID = Math.floor(now.getTime() / 1000 / (tf * 60));

        for (let i = 1; i <= 20; i++) {
            const period = (BigInt(startID) - BigInt(i)).toString();
            const num = Math.floor(Math.random() * 10);
            this.state[tf].history.push({
                period: period,
                number: num,
                bigSmall: num >= 5 ? 'Big' : 'Small',
                color: this.determineColor(num)
            });
        }
    }

    // --- Interaction ---

    openBetModal(type) {
        this.modalState.betType = type;
        this.modalState.multiplier = 1;
        this.modalState.qty = 1;

        let colorClass = '';
        let title = '';

        if (typeof type === 'number') {
            title = `Select ${type}`;
            colorClass = 'blue';
        } else {
            title = `Join ${type}`;
            if (type === 'big') colorClass = 'orange';
            else if (type === 'small') colorClass = 'blue';
            else colorClass = type;
        }

        const header = document.querySelector('.modal-header');
        header.className = `modal-header ${colorClass}`;

        // Override backgrounds manually for gradient consistency
        if (type === 'green') header.style.background = 'var(--gradient-green)';
        else if (type === 'red') header.style.background = 'var(--gradient-red)';
        else if (type === 'violet') header.style.background = 'var(--gradient-violet)';
        else if (type === 'big') header.style.background = 'var(--primary)';
        else if (type === 'small') header.style.background = '#6c757d';
        else header.style.background = 'var(--primary)';

        document.getElementById('modal-title').textContent = title;
        document.getElementById('bet-modal').classList.remove('hidden');
        this.updateModalCalc();
    }

    closeBetModal() {
        document.getElementById('bet-modal').classList.add('hidden');
    }

    adjustQty(delta) {
        const newQty = this.modalState.qty + delta;
        if (newQty < 1) return;
        this.modalState.qty = newQty;
        this.updateModalCalc();
    }

    setMoneyMultiplier(val) {
        this.modalState.multiplier = val;
        this.updateModalCalc();
    }

    updateModalCalc() {
        document.getElementById('bet-qty').textContent = this.modalState.qty;
        const total = this.modalState.multiplier * this.modalState.qty;
        document.getElementById('total-amount').textContent = total;
        document.getElementById('confirm-amount').textContent = total.toFixed(2);

        document.querySelectorAll('.money-btn').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.val) === this.modalState.multiplier);
        });
    }

    confirmBet() {
        const totalBet = this.modalState.multiplier * this.modalState.qty;

        if (this.balance < totalBet) {
            alert('Insufficient Balance');
            return;
        }

        this.balance -= totalBet;

        // Add bet to CURRENT timeframe
        const currentPeriod = this.state[this.activeTimeframe].period;

        this.state[this.activeTimeframe].bets.unshift({
            period: currentPeriod,
            timeframe: this.activeTimeframe,
            type: this.modalState.betType,
            amount: totalBet,
            status: 'pending',
            result: 0,
            time: new Date().toLocaleTimeString()
        });

        this.closeBetModal();
        this.updateUI();
        this.renderAll();
    }

    // --- Rendering ---

    updateUI() {
        document.getElementById('user-balance').textContent = this.balance.toFixed(2);
    }

    renderAll() {
        this.renderHistory();
        this.renderMyRecord();
        this.renderChart();
    }

    renderHistory() {
        const container = document.getElementById('history-list');
        if (!container) return;
        container.innerHTML = '';

        this.state[this.activeTimeframe].history.forEach(item => {
            const row = document.createElement('div');
            row.className = 'record-row';

            const colorDots = item.color.map(c => `<div class="dot ${c}"></div>`).join('');

            row.innerHTML = `
                <div class="period">${item.period.slice(-4)}</div>
                <div class="number" style="color: ${item.color.includes('green') ? 'var(--green)' : 'var(--red)'}">${item.number}</div>
                <div class="big-small">${item.bigSmall}</div>
                <div class="colors">${colorDots}</div>
            `;
            container.appendChild(row);
        });
    }

    renderMyRecord() {
        const container = document.getElementById('my-history-list');
        if (!container) return;
        container.innerHTML = '';

        const bets = this.state[this.activeTimeframe].bets;

        if (bets.length === 0) {
            container.innerHTML = '<div class="empty-state" style="padding:20px; text-align:center; color:#888;">No bets yet</div>';
            return;
        }

        bets.forEach(bet => {
            const row = document.createElement('div');
            row.className = 'record-row';
            row.style.gridTemplateColumns = '1fr 1fr 1fr 1fr';

            const statusColor = bet.status === 'win' ? 'var(--green)' : (bet.status === 'lose' ? 'var(--red)' : 'var(--primary)');

            row.innerHTML = `
                <div class="period">${bet.period.slice(-4)}</div>
                <div class="number">${bet.type}</div>
                <div class="status" style="color: ${statusColor}">${bet.status}</div>
                <div class="outcome">${bet.status === 'pending' ? '--' : (bet.status === 'win' ? '+' + bet.result : bet.result)}</div>
            `;
            container.appendChild(row);
        });
    }

    renderChart() {
        let container = document.getElementById('chart-container');
        if (!container) {
            const tabContent = document.getElementById('chart');
            if (tabContent) {
                tabContent.innerHTML = `
                    <div id="chart-container" class="chart-container">
                        <div class="chart-header">
                            <div>Period</div>
                            <div>0</div><div>1</div><div>2</div><div>3</div><div>4</div>
                            <div>5</div><div>6</div><div>7</div><div>8</div><div>9</div>
                        </div>
                        <div id="chart-rows"></div>
                    </div>
                `;
                container = document.getElementById('chart-rows');
            } else {
                return;
            }
        } else {
            container = document.getElementById('chart-rows');
        }

        container.innerHTML = '';

        this.state[this.activeTimeframe].history.forEach(item => {
            const row = document.createElement('div');
            row.className = 'chart-row';

            let cells = `<div class="chart-period">${item.period.slice(-4)}</div>`;

            for (let i = 0; i <= 9; i++) {
                if (item.number === i) {
                    let colorClass = '';
                    if ([0, 5].includes(i)) colorClass = 'violet';
                    else if ([1, 3, 7, 9].includes(i)) colorClass = 'green';
                    else colorClass = 'red';

                    cells += `<div class="chart-num active ${colorClass}">${i}</div>`;
                } else {
                    cells += `<div class="chart-num">${i}</div>`;
                }
            }

            row.innerHTML = cells;
            container.appendChild(row);
        });
    }

    showResultPopup(bet, isWin, amount) {
        const popup = document.createElement('div');
        popup.className = `result-popup ${isWin ? 'win' : 'lose'}`;

        popup.innerHTML = `
            <div class="result-content">
                <div class="result-header">${isWin ? 'Congratulations' : 'Sorry'}</div>
                <div class="result-amount">${isWin ? '+' : ''}${amount.toFixed(2)}</div>
                <div class="result-desc">${isWin ? 'Bonus' : 'Loss'}</div>
                <div class="result-id">Period: ${bet.period}</div>
                <button class="close-popup-btn">Close</button>
            </div>
        `;

        document.body.appendChild(popup);

        const close = () => {
            popup.classList.add('fade-out');
            setTimeout(() => popup.remove(), 500);
        };

        popup.querySelector('.close-popup-btn').addEventListener('click', close);
        setTimeout(close, 3000);
    }
}
