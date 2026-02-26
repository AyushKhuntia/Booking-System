document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);
    const state = { user: null, currentBatch: 1, selectedDate: new Date().toISOString().split('T')[0], seats: [], bookings: {} };
    const views = { landing: $('landing-view'), auth: $('auth-view'), dashboard: $('dashboard-view') };
    const ui = {
        navActions: $('nav-actions'), btnGetStarted: $('btn-get-started'), loginForm: $('login-form'),
        usernameInput: $('username'), passwordInput: $('password'), authError: $('auth-error'),
        batchSelect: $('batch-select'), dateSelect: $('date-select'), refreshBtn: $('refresh-btn'),
        seatGrid: $('seat-grid'), toast: $('notification-toast'), toastTitle: $('toast-title'),
        toastMessage: $('toast-message'), toastClose: $('toast-close'), toastIcon: $('toast-icon'),
        allocTbody: $('allocation-tbody'), activityFeed: $('activity-feed'),
        scTotal: $('sc-total'), scAvailable: $('sc-available'), scBooked: $('sc-booked'), scYours: $('sc-yours'),
        themeToggle: $('theme-toggle'), iconSun: $('icon-sun'), iconMoon: $('icon-moon'),
        confirmOverlay: $('confirm-overlay'), confirmTitle: $('confirm-title'),
        confirmMessage: $('confirm-message'), confirmDetails: $('confirm-details'),
        confirmOk: $('confirm-ok'), confirmCancel: $('confirm-cancel')
    };
    if (!ui.seatGrid) { console.error('Critical DOM element missing'); return; }

    // ===== THEME =====
    function initTheme() {
        const saved = localStorage.getItem('theme') || 'light';
        applyTheme(saved);
    }
    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        if (ui.iconSun && ui.iconMoon) {
            ui.iconSun.style.display = theme === 'light' ? 'block' : 'none';
            ui.iconMoon.style.display = theme === 'dark' ? 'block' : 'none';
        }
        localStorage.setItem('theme', theme);
    }
    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
    }

    // ===== SCROLL REVEAL =====
    function initScrollReveal() {
        const obs = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    const d = parseFloat(e.target.style.getPropertyValue('--delay')) || 0;
                    setTimeout(() => e.target.classList.add('revealed'), d * 1000);
                    obs.unobserve(e.target);
                }
            });
        }, { threshold: 0.12 });
        document.querySelectorAll('.scroll-reveal').forEach(el => obs.observe(el));
    }

    // ===== ANIMATED COUNTERS =====
    function animateCounters() {
        document.querySelectorAll('.stat-number[data-count]').forEach(el => {
            const target = +el.dataset.count, dur = 1400;
            const obs = new IntersectionObserver(entries => {
                if (entries[0].isIntersecting) {
                    const start = performance.now();
                    (function tick(now) {
                        const p = Math.min((now - start) / dur, 1);
                        el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
                        if (p < 1) requestAnimationFrame(tick);
                    })(performance.now());
                    obs.unobserve(el);
                }
            }, { threshold: 0.5 });
            obs.observe(el);
        });
    }

    // ===== INIT =====
    function init() {
        initTheme();
        initScrollReveal();
        animateCounters();
        setupEventListeners();
        try {
            const stored = localStorage.getItem('user');
            if (stored && ApiService.getToken()) {
                state.user = JSON.parse(stored);
                state.currentBatch = state.user.batchNumber;
                ui.batchSelect.value = state.currentBatch;
                ui.dateSelect.value = state.selectedDate;
                showView('dashboard');
                loadSeats();
                loadRecentActivity();
            } else { showView('landing'); }
        } catch (e) { localStorage.removeItem('user'); ApiService.clearToken(); showView('landing'); }
        updateNavigation();
    }

    function showView(name) {
        Object.values(views).forEach(v => { if (v) v.classList.remove('active'); });
        setTimeout(() => { if (views[name]) views[name].classList.add('active'); updateNavigation(); }, 40);
    }

    function updateNavigation() {
        if (!ui.navActions) return;
        ui.navActions.innerHTML = '';
        if (state.user) {
            const info = document.createElement('span');
            info.style.cssText = 'color:var(--text-secondary);font-weight:500;font-size:0.9rem';
            info.textContent = `${state.user.username} · Batch ${state.user.batchNumber}`;
            const btn = document.createElement('button');
            btn.className = 'btn-ghost'; btn.textContent = 'Sign Out';
            btn.addEventListener('click', handleLogout);
            ui.navActions.append(info, btn);
        } else {
            const btn = document.createElement('button');
            btn.className = 'btn-ghost';
            const isAuth = views.auth && views.auth.classList.contains('active');
            if (isAuth) { btn.textContent = '← Home'; btn.addEventListener('click', () => showView('landing')); }
            else { btn.textContent = 'Sign In'; btn.addEventListener('click', () => showView('auth')); }
            ui.navActions.appendChild(btn);
        }
    }

    function setupEventListeners() {
        if (ui.btnGetStarted) ui.btnGetStarted.addEventListener('click', () => showView('auth'));
        if (ui.loginForm) ui.loginForm.addEventListener('submit', handleLogin);
        if (ui.batchSelect) ui.batchSelect.addEventListener('change', e => { state.currentBatch = e.target.value; loadSeats(); });
        if (ui.dateSelect) ui.dateSelect.addEventListener('change', e => { state.selectedDate = e.target.value; loadSeats(); });
        if (ui.refreshBtn) ui.refreshBtn.addEventListener('click', () => { loadSeats(); loadRecentActivity(); });
        if (ui.toastClose) ui.toastClose.addEventListener('click', () => ui.toast.classList.remove('show'));
        if (ui.themeToggle) ui.themeToggle.addEventListener('click', toggleTheme);
    }

    // ===== TOAST =====
    let toastTimer;
    function showToast(msg, type = 'success') {
        clearTimeout(toastTimer);
        ui.toast.className = `toast show ${type}`;
        ui.toastTitle.textContent = type === 'error' ? 'Error' : 'Success';
        ui.toastMessage.textContent = msg;
        ui.toastIcon.innerHTML = type === 'error'
            ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
            : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
        toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 4200);
    }

    // ===== AUTH =====
    async function handleLogin(e) {
        e.preventDefault();
        const btn = ui.loginForm.querySelector('button[type=submit]');
        const origText = btn.innerHTML;
        btn.innerHTML = '<div class="spinner" style="width:18px;height:18px;border-width:2.5px"></div>'; btn.disabled = true;
        try {
            ui.authError.textContent = '';
            const data = await ApiService.login(ui.usernameInput.value, ui.passwordInput.value);
            ApiService.setToken(data.token);
            state.user = { id: data.id, username: data.username, role: data.role, batchNumber: data.batchNumber };
            localStorage.setItem('user', JSON.stringify(state.user));
            state.currentBatch = state.user.batchNumber;
            ui.batchSelect.value = state.currentBatch;
            ui.dateSelect.value = state.selectedDate;
            ui.passwordInput.value = '';
            showView('dashboard'); loadSeats(); loadRecentActivity();
            showToast('Welcome back, ' + state.user.username + '!');
        } catch (err) { ui.authError.textContent = err.message || 'Login failed.'; }
        finally { btn.innerHTML = origText; btn.disabled = false; }
    }
    function handleLogout() { ApiService.clearToken(); localStorage.removeItem('user'); state.user = null; showView('landing'); }

    // ===== DASHBOARD =====
    async function loadSeats() {
        ui.seatGrid.innerHTML = '<div class="loader"><div class="spinner"></div><span>Loading floor map...</span></div>';
        try {
            const data = await ApiService.getSeats(state.currentBatch, state.selectedDate);
            state.seats = data.seats || [];
            state.bookings = data.bookings || {};
            renderSeats();
            renderAllocationTable();
            updateSummaryCards();
        } catch (err) {
            ui.seatGrid.innerHTML = '<div class="loader" style="color:var(--color-danger)">Connection Offline. Backend unreachable.</div>';
            showToast(err.message, 'error');
            if (err.message && err.message.includes('Unauthorized')) handleLogout();
        }
    }

    function updateSummaryCards() {
        const total = state.seats.length;
        let booked = 0, yours = 0;
        state.seats.forEach(s => {
            const bk = state.bookings[s.id];
            if (bk) { booked++; if (bk.userId === state.user.id) yours++; }
            else if (s.type === 'DESIGNATED' && s.assignedUser && s.assignedUser.id === state.user.id) yours++;
        });
        if (ui.scTotal) ui.scTotal.textContent = total;
        if (ui.scAvailable) ui.scAvailable.textContent = total - booked;
        if (ui.scBooked) ui.scBooked.textContent = booked;
        if (ui.scYours) ui.scYours.textContent = yours;
    }

    function renderSeats() {
        ui.seatGrid.innerHTML = '';
        if (!state.seats.length) { ui.seatGrid.innerHTML = '<div class="loader">No seats in this sector.</div>'; return; }
        const sorted = [...state.seats].sort((a, b) => {
            if (a.type !== b.type) return a.type === 'DESIGNATED' ? -1 : 1;
            return parseInt(a.seatNumber.match(/\d+$/)?.[0] || 0) - parseInt(b.seatNumber.match(/\d+$/)?.[0] || 0);
        });
        const frag = document.createDocumentFragment();
        sorted.forEach((seat, i) => {
            const el = document.createElement('div');
            el.style.animationDelay = `${i * 0.018}s`;
            const isBooked = state.bookings[seat.id] !== undefined;
            const bk = state.bookings[seat.id];
            let isOwned = (isBooked && bk.userId === state.user.id) ||
                (!isBooked && seat.type === 'DESIGNATED' && seat.assignedUser && seat.assignedUser.id === state.user.id);
            const cls = ['seat'];
            if (isBooked) { cls.push('booked'); if (isOwned) cls.push('owned'); }
            else { cls.push('available', seat.type.toLowerCase()); if (isOwned) cls.push('owned'); }
            el.className = cls.join(' ');
            const label = seat.seatNumber.split('-')[1];
            el.innerHTML = isOwned ? `<span class="seat-yours">YOU</span><span>${label}</span>` : `<span>${label}</span>`;
            if (isBooked) el.title = `Booked by ${bk.username}`;
            else if (seat.type === 'DESIGNATED') el.title = seat.assignedUser ? `Designated: ${seat.assignedUser.username}` : 'Designated (Unassigned)';
            else el.title = 'Available Floater';
            if (!isBooked && !isOwned) el.addEventListener('click', () => handleBookSeat(seat));
            frag.appendChild(el);
        });
        ui.seatGrid.appendChild(frag);
    }

    // ===== ALLOCATION TABLE =====
    function renderAllocationTable() {
        if (!ui.allocTbody) return;
        ui.allocTbody.innerHTML = '';
        const sorted = [...state.seats].sort((a, b) => {
            if (a.type !== b.type) return a.type === 'DESIGNATED' ? -1 : 1;
            return parseInt(a.seatNumber.match(/\d+$/)?.[0] || 0) - parseInt(b.seatNumber.match(/\d+$/)?.[0] || 0);
        });
        let count = 0;
        sorted.forEach(seat => {
            const isBooked = state.bookings[seat.id] !== undefined;
            const bk = state.bookings[seat.id];
            const hasAssign = seat.assignedUser !== null;
            if (!isBooked && !hasAssign) return;
            const isOwned = (isBooked && bk.userId === state.user.id) || (!isBooked && seat.type === 'DESIGNATED' && seat.assignedUser && seat.assignedUser.id === state.user.id);
            const tr = document.createElement('tr');
            const tc = seat.type === 'DESIGNATED' ? 'type-designated' : 'type-floater';
            let badge, who, dt;
            if (isBooked) {
                badge = isOwned ? '<span class="badge-status badge-yours"><span class="badge-dot"></span>Yours</span>' : '<span class="badge-status badge-booked"><span class="badge-dot"></span>Booked</span>';
                who = bk.username; dt = state.selectedDate;
            } else {
                badge = '<span class="badge-status badge-available"><span class="badge-dot"></span>Open</span>';
                who = hasAssign ? seat.assignedUser.username : '—'; dt = 'Permanent';
            }
            tr.innerHTML = `<td><strong>${seat.seatNumber}</strong></td><td><span class="type-chip ${tc}">${seat.type}</span></td><td>${badge}</td><td>${who}</td><td>${dt}</td>`;
            ui.allocTbody.appendChild(tr); count++;
        });
        if (!count) ui.allocTbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-tertiary);padding:2rem">No active allocations.</td></tr>';
    }

    // ===== RECENT ACTIVITY =====
    async function loadRecentActivity() {
        if (!ui.activityFeed) return;
        try {
            const items = await ApiService.getRecentActivity();
            renderActivity(items);
        } catch (e) {
            ui.activityFeed.innerHTML = '<div class="activity-empty">Unable to load activity.</div>';
        }
    }
    function renderActivity(items) {
        if (!ui.activityFeed) return;
        ui.activityFeed.innerHTML = '';
        if (!items || !items.length) { ui.activityFeed.innerHTML = '<div class="activity-empty">No recent bookings yet. Be the first!</div>'; return; }
        items.forEach((item, i) => {
            const div = document.createElement('div');
            div.className = 'activity-item';
            div.style.animationDelay = `${i * 0.05}s`;
            const avClass = item.seatType === 'DESIGNATED' ? 'av-d' : 'av-f';
            const initial = item.username.charAt(0).toUpperCase();
            div.innerHTML = `
                <div class="activity-avatar ${avClass}">${initial}</div>
                <div class="activity-info">
                    <div class="activity-user">${item.username}</div>
                    <div class="activity-desc">Booked <strong>${item.seatNumber}</strong> (Batch ${item.batchNumber})</div>
                </div>
                <div class="activity-time">${item.date}</div>`;
            ui.activityFeed.appendChild(div);
        });
    }

    // ===== CUSTOM CONFIRM MODAL =====
    function showConfirmModal(seat) {
        return new Promise(resolve => {
            ui.confirmTitle.textContent = 'Confirm Booking';
            ui.confirmMessage.textContent = 'You are about to reserve the following seat.';
            ui.confirmDetails.innerHTML = `
                <span class="cd-seat">${seat.seatNumber}</span>
                <span class="cd-date">${state.selectedDate}</span>`;
            ui.confirmOverlay.classList.add('active');

            function cleanup(result) {
                ui.confirmOverlay.classList.remove('active');
                ui.confirmOk.removeEventListener('click', onOk);
                ui.confirmCancel.removeEventListener('click', onCancel);
                ui.confirmOverlay.removeEventListener('click', onBackdrop);
                resolve(result);
            }
            function onOk() { cleanup(true); }
            function onCancel() { cleanup(false); }
            function onBackdrop(e) { if (e.target === ui.confirmOverlay) cleanup(false); }

            ui.confirmOk.addEventListener('click', onOk);
            ui.confirmCancel.addEventListener('click', onCancel);
            ui.confirmOverlay.addEventListener('click', onBackdrop);
        });
    }

    async function handleBookSeat(seat) {
        const confirmed = await showConfirmModal(seat);
        if (!confirmed) return;
        try {
            await ApiService.bookSeat(seat.id, state.selectedDate);
            showToast(`${seat.seatNumber} booked successfully!`, 'success');
            loadSeats(); loadRecentActivity();
        } catch (err) { showToast(err.message, 'error'); }
    }

    init();
});
