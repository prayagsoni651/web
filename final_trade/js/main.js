document.addEventListener('DOMContentLoaded', () => {
    // Initialize Game
    window.game = new WingoGame();

    // Tab Switching for History
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.style.display = 'none');

            tab.classList.add('active');
            const targetId = tab.dataset.target;
            const targetContent = document.getElementById(targetId);
            if (targetContent) {
                targetContent.style.display = 'block';
                // Trigger render if needed (chart needs dimensions sometimes)
                if (targetId === 'chart') window.game.renderChart();
            }
        });
    });

    // Money Select Button Events
    document.querySelectorAll('.money-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const val = parseInt(btn.dataset.val);
            window.game.setMoneyMultiplier(val);
        });
    });

    // Timeframe Nav
    const timeNavs = document.querySelectorAll('.nav-item');
    timeNavs.forEach(nav => {
        nav.addEventListener('click', () => {
            timeNavs.forEach(n => n.classList.remove('active'));
            nav.classList.add('active');

            const min = parseInt(nav.dataset.time);
            window.game.setActiveTimeframe(min);
        });
    });

    // Footer Nav Interaction (Visual Only)
    const footerNavs = document.querySelectorAll('.tab-bar-item');
    footerNavs.forEach(nav => {
        nav.addEventListener('click', () => {
            footerNavs.forEach(n => n.classList.remove('active'));
            nav.classList.add('active');

            // Simple alerts for un-implemented pages
            const text = nav.querySelector('span').textContent;
            if (text !== 'Main' && text !== 'Home') {
                alert(`${text} section coming soon!`);
            }
        });
    });

    // Header Music Toggle
    document.querySelector('.music-btn').addEventListener('click', () => {
        const enabled = window.audioController.toggle();
        const icon = document.querySelector('.music-btn i');
        icon.className = enabled ? 'ri-volume-up-line' : 'ri-volume-mute-line';
    });

    // Recharge / Withdraw
    document.querySelector('.recharge-btn').addEventListener('click', () => {
        alert('Payment Gateway Integration Pending.\n(Mock Recharge coming soon)');
    });

    document.querySelector('.withdraw-btn').addEventListener('click', () => {
        alert('Please bet more to unlock withdraw.');
    });

    document.querySelector('.support-btn').addEventListener('click', () => {
        alert('Support Chat is offline.');
    });

    document.querySelector('.refresh-btn').addEventListener('click', () => {
        window.location.reload();
    });
});
