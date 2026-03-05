/* ============================================================
   Blood Bank — Staff Dashboard Script
   ============================================================ */

(function () {
    'use strict';

    var KEYS = {
        stock: 'bb_stock', users: 'bb_users', staff: 'bb_staff',
        requests: 'bb_requests', appointments: 'bb_appointments',
        session: 'bb_session', provisions: 'bb_provisions', nextId: 'bb_nextId',
        shifts: 'bb_shifts'
    };

    function get(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
    function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
    function getSession() { try { return JSON.parse(localStorage.getItem(KEYS.session) || 'null'); } catch (e) { return null; } }
    function getNextId() {
        var id = parseInt(localStorage.getItem(KEYS.nextId) || '100');
        localStorage.setItem(KEYS.nextId, String(id + 1));
        return id;
    }

    // Auth guard
    var session = getSession();
    if (!session || session.role !== 'staff') {
        window.location.href = 'index.html';
        return;
    }

    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    document.getElementById('staffName').textContent = session.name || 'Staff';

    function escapeHtml(str) {
        if (str == null) return '';
        var d = document.createElement('div');
        d.textContent = String(str);
        return d.innerHTML;
    }

    // ============================================================
    // Toast
    // ============================================================
    function showToast(msg, type) {
        type = type || 'info';
        var container = document.getElementById('toastContainer');
        if (!container) return;
        var icons = {
            success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };
        var toast = document.createElement('div');
        toast.className = 'toast ' + type;
        toast.innerHTML = '<span class="toast-icon">' + (icons[type] || icons.info) + '</span>' +
            '<span class="toast-message">' + escapeHtml(msg) + '</span>' +
            '<button class="toast-close">&times;</button>';
        container.appendChild(toast);
        toast.querySelector('.toast-close').addEventListener('click', function () { removeToast(toast); });
        setTimeout(function () { removeToast(toast); }, 4000);
    }
    function removeToast(t) { if (!t || !t.parentNode) return; t.classList.add('fade-out'); setTimeout(function () { t.remove(); }, 300); }

    // ============================================================
    // Navigation
    // ============================================================
    var navItems = document.querySelectorAll('.nav-item');
    var sections = document.querySelectorAll('.content-section');
    var pageTitle = document.getElementById('pageTitle');
    var sectionTitles = {
        dashboard: 'Dashboard', availability: 'Blood Availability',
        appointments: 'Appointments', requests: 'Blood Requests'
    };

    navItems.forEach(function (item) {
        item.addEventListener('click', function (e) { e.preventDefault(); switchSection(item.dataset.section); });
    });

    function switchSection(name) {
        navItems.forEach(function (n) { n.classList.remove('active'); });
        sections.forEach(function (s) { s.classList.remove('active'); });
        var nav = document.querySelector('[data-section="' + name + '"]');
        var sec = document.getElementById('section' + capitalize(name));
        if (nav) nav.classList.add('active');
        if (sec) { sec.classList.add('active'); sec.style.animation = 'none'; sec.offsetHeight; sec.style.animation = ''; }
        if (pageTitle) pageTitle.textContent = sectionTitles[name] || 'Dashboard';
        if (name === 'dashboard') loadDashboard();
        else if (name === 'availability') loadAvailability();
        else if (name === 'appointments') loadAppointments('pending');
        else if (name === 'requests') loadRequests('pending');
        checkShiftStatus();
        sidebar.classList.remove('open');
    }

    function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    var mobileToggle = document.getElementById('mobileToggle');
    if (mobileToggle) { mobileToggle.addEventListener('click', function () { sidebar.classList.toggle('open'); }); }

    document.getElementById('logoutBtn').addEventListener('click', function () {
        localStorage.removeItem(KEYS.session);
        window.location.href = 'index.html';
    });

    // ============================================================
    // DASHBOARD
    // ============================================================
    function loadDashboard() {
        var stocks = get(KEYS.stock);
        var requests = get(KEYS.requests);
        var appointments = get(KEYS.appointments);

        var total = 0, low = 0;
        for (var i = 0; i < stocks.length; i++) {
            total += stocks[i].unitsAvailable;
            if (stocks[i].unitsAvailable <= 5) low++;
        }
        document.getElementById('statTotalUnits').textContent = total;
        document.getElementById('statLowStock').textContent = low;

        var pendingAppts = appointments.filter(function (a) { return a.status === 'Pending'; }).length;
        var pendingReqs = requests.filter(function (r) { return r.status === 'Pending'; }).length;
        document.getElementById('statTotalAppts').textContent = pendingAppts;
        document.getElementById('statPendingReqs').textContent = pendingReqs;

        // Stock bars
        var maxU = 1;
        for (var i = 0; i < stocks.length; i++) { if (stocks[i].unitsAvailable > maxU) maxU = stocks[i].unitsAvailable; }
        var bars = document.getElementById('dashboardStockBars');
        bars.innerHTML = '';
        for (var i = 0; i < stocks.length; i++) {
            var pct = Math.round((stocks[i].unitsAvailable / maxU) * 100);
            bars.innerHTML += '<div class="stock-bar-item">' +
                '<span class="stock-bar-label">' + escapeHtml(stocks[i].bloodGroup) + '</span>' +
                '<div class="stock-bar-track"><div class="stock-bar-fill" style="width:' + pct + '%"></div></div>' +
                '<span class="stock-bar-value">' + stocks[i].unitsAvailable + ' u</span></div>';
        }

        // Recent requests
        var recent = requests.slice(-5).reverse();
        var list = document.getElementById('recentRequestsList');
        if (recent.length === 0) {
            list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:1rem;">No requests yet.</p>';
        } else {
            list.innerHTML = '';
            recent.forEach(function (r) {
                var statusClass = r.status === 'Approved' ? 'status-approved' : r.status === 'Rejected' ? 'status-rejected' : 'status-pending';
                list.innerHTML += '<div class="recent-donor-item">' +
                    '<span class="blood-badge">' + escapeHtml(r.bloodGroup) + '</span>' +
                    '<div class="recent-donor-info"><div class="name">' + escapeHtml(r.userName || 'User') + '</div>' +
                    '<div class="details">' + escapeHtml(r.urgency) + ' &bull; ' + (r.date || '') + '</div></div>' +
                    '<span class="status-badge ' + statusClass + '">' + escapeHtml(r.status) + '</span></div>';
            });
        }
    }

    // ============================================================
    // AVAILABILITY (Read-only stock view for staff)
    // ============================================================
    function loadAvailability() {
        var stocks = get(KEYS.stock);
        var grid = document.getElementById('staffStockGrid');
        grid.innerHTML = '';
        for (var i = 0; i < stocks.length; i++) {
            var s = stocks[i];
            var statusClass = 'high', statusText = 'Sufficient';
            if (s.unitsAvailable <= 3) { statusClass = 'low'; statusText = 'Critical'; }
            else if (s.unitsAvailable <= 8) { statusClass = 'medium'; statusText = 'Moderate'; }
            grid.innerHTML += '<div class="stock-card">' +
                '<div class="stock-card-group">' + escapeHtml(s.bloodGroup) + '</div>' +
                '<span class="stock-status ' + statusClass + '">' + statusText + '</span>' +
                '<div class="stock-card-units">' + s.unitsAvailable + '</div>' +
                '<div class="stock-card-label">Units Available</div></div>';
        }
    }

    // ============================================================
    // APPOINTMENTS
    // ============================================================
    var currentAptFilter = 'pending';
    document.querySelectorAll('[data-apt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            document.querySelectorAll('[data-apt]').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            currentAptFilter = btn.dataset.apt;
            loadAppointments(currentAptFilter);
        });
    });

    function loadAppointments(filter) {
        var appointments = get(KEYS.appointments);
        var filtered = filter === 'all' ? appointments : appointments.filter(function (a) { return a.status.toLowerCase() === filter; });
        var tbody = document.getElementById('appointmentsBody');
        var empty = document.getElementById('appointmentsEmpty');
        tbody.innerHTML = '';
        if (filtered.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        filtered.forEach(function (a) {
            var statusClass = a.status === 'Approved' ? 'status-approved' : a.status === 'Rejected' ? 'status-rejected' : 'status-pending';
            var actions = a.status === 'Pending'
                ? '<button class="btn btn-sm btn-success" onclick="window._approveApt(' + a.id + ')">Approve</button> ' +
                '<button class="btn btn-sm btn-danger-sm" onclick="window._rejectApt(' + a.id + ')">Reject</button>'
                : '<span style="color:var(--text-muted);font-size:0.8rem;">' + escapeHtml(a.status) + '</span>';
            tbody.innerHTML += '<tr>' +
                '<td>#' + a.id + '</td>' +
                '<td>' + escapeHtml(a.userName || 'User') + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(a.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(a.units) + '</td>' +
                '<td>' + escapeHtml(a.appointmentDate) + '</td>' +
                '<td>' + escapeHtml(a.timeSlot) + '</td>' +
                '<td><span class="status-badge ' + statusClass + '">' + escapeHtml(a.status) + '</span></td>' +
                '<td class="actions">' + actions + '</td></tr>';
        });
    }

    window._approveApt = function (id) {
        var apts = get(KEYS.appointments);
        var apt = null;
        for (var i = 0; i < apts.length; i++) {
            if (apts[i].id === id) { apt = apts[i]; apts[i].status = 'Approved'; break; }
        }
        if (!apt) return;
        save(KEYS.appointments, apts);
        // Increase stock
        var stocks = get(KEYS.stock);
        for (var i = 0; i < stocks.length; i++) {
            if (stocks[i].bloodGroup === apt.bloodGroup) {
                stocks[i].unitsAvailable += parseInt(apt.units) || 1;
                break;
            }
        }
        save(KEYS.stock, stocks);
        showToast('Appointment approved. Stock updated!', 'success');
        loadAppointments(currentAptFilter);
    };

    window._rejectApt = function (id) {
        var apts = get(KEYS.appointments);
        for (var i = 0; i < apts.length; i++) {
            if (apts[i].id === id) { apts[i].status = 'Rejected'; break; }
        }
        save(KEYS.appointments, apts);
        showToast('Appointment rejected.', 'error');
        loadAppointments(currentAptFilter);
    };

    // ============================================================
    // BLOOD REQUESTS
    // ============================================================
    var currentReqFilter = 'pending';
    document.querySelectorAll('[data-req]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            document.querySelectorAll('[data-req]').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            currentReqFilter = btn.dataset.req;
            loadRequests(currentReqFilter);
        });
    });

    function loadRequests(filter) {
        var requests = get(KEYS.requests);
        var filtered = filter === 'all' ? requests : requests.filter(function (r) { return r.status.toLowerCase() === filter; });
        var tbody = document.getElementById('requestsBody');
        var empty = document.getElementById('requestsEmpty');
        tbody.innerHTML = '';
        if (filtered.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        filtered.forEach(function (r) {
            var statusClass = r.status === 'Approved' ? 'status-approved' : r.status === 'Rejected' ? 'status-rejected' : 'status-pending';
            var urgClass = r.urgency === 'Emergency' ? 'urgency-emergency' : r.urgency === 'Urgent' ? 'urgency-urgent' : '';
            var actions = r.status === 'Pending'
                ? '<button class="btn btn-sm btn-success" onclick="window._approveReq(' + r.id + ')">Approve</button> ' +
                '<button class="btn btn-sm btn-danger-sm" onclick="window._rejectReq(' + r.id + ')">Reject</button>'
                : '<span style="color:var(--text-muted);font-size:0.8rem;">' + escapeHtml(r.status) + '</span>';
            tbody.innerHTML += '<tr>' +
                '<td>#' + r.id + '</td>' +
                '<td>' + escapeHtml(r.userName || 'User') + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(r.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(r.units) + '</td>' +
                '<td><span class="' + urgClass + '">' + escapeHtml(r.urgency) + '</span></td>' +
                '<td>' + escapeHtml(r.date) + '</td>' +
                '<td><span class="status-badge ' + statusClass + '">' + escapeHtml(r.status) + '</span></td>' +
                '<td class="actions">' + actions + '</td></tr>';
        });
    }

    window._approveReq = function (id) {
        var reqs = get(KEYS.requests);
        for (var i = 0; i < reqs.length; i++) {
            if (reqs[i].id === id) { reqs[i].status = 'Approved'; break; }
        }
        save(KEYS.requests, reqs);
        showToast('Blood request approved!', 'success');
        loadRequests(currentReqFilter);
    };

    window._rejectReq = function (id) {
        var reqs = get(KEYS.requests);
        for (var i = 0; i < reqs.length; i++) {
            if (reqs[i].id === id) { reqs[i].status = 'Rejected'; break; }
        }
        save(KEYS.requests, reqs);
        showToast('Blood request rejected.', 'error');
        loadRequests(currentReqFilter);
    };



    // ============================================================
    // SHIFT STATUS CHECK
    // ============================================================
    function isOnShift() {
        var shifts = get(KEYS.shifts);
        var now = new Date();
        var today = now.toISOString().slice(0, 10);
        var hour = now.getHours();
        var activeShift = null;
        for (var i = 0; i < shifts.length; i++) {
            var sh = shifts[i];
            if (sh.staffId === session.id && sh.startDate <= today && sh.endDate >= today) {
                activeShift = sh; break;
            }
        }
        if (!activeShift) return { onShift: false, shiftObj: null };
        var shiftType = activeShift.shiftType;
        var inHours = false;
        if (shiftType === 'Morning') { inHours = hour >= 6 && hour < 14; }
        else if (shiftType === 'Afternoon') { inHours = hour >= 14 && hour < 22; }
        else if (shiftType === 'Night') { inHours = hour >= 22 || hour < 6; }
        return { onShift: inHours, shiftObj: activeShift };
    }

    function checkShiftStatus() {
        var banner = document.getElementById('shiftBanner');
        var bannerText = document.getElementById('shiftBannerText');
        if (!banner || !bannerText) return;

        var result = isOnShift();
        banner.style.display = 'flex';

        if (result.onShift) {
            banner.style.background = 'rgba(34,197,94,0.15)';
            banner.style.border = '1px solid rgba(34,197,94,0.4)';
            banner.style.color = '#16a34a';
            bannerText.textContent = '\u2713 You are currently on shift (' + result.shiftObj.shiftType + ')  •  ' +
                result.shiftObj.startDate + ' to ' + result.shiftObj.endDate;
        } else if (result.shiftObj) {
            banner.style.background = 'rgba(239,68,68,0.1)';
            banner.style.border = '1px solid rgba(239,68,68,0.35)';
            banner.style.color = '#dc2626';
            bannerText.textContent = '\u2717 You are currently off-shift. Your shift (' + result.shiftObj.shiftType + ') starts at: ' +
                (result.shiftObj.shiftType === 'Morning' ? '06:00' : result.shiftObj.shiftType === 'Afternoon' ? '14:00' : '22:00');
        } else {
            banner.style.background = 'rgba(239,68,68,0.1)';
            banner.style.border = '1px solid rgba(239,68,68,0.35)';
            banner.style.color = '#dc2626';
            bannerText.textContent = '\u2717 No shift has been assigned to you. Please contact the administrator.';
        }

        // Disable or enable action buttons based on shift status
        setTimeout(function () {
            var actionBtns = document.querySelectorAll('.btn-success, .btn-danger-sm');
            actionBtns.forEach(function (btn) {
                btn.disabled = !result.onShift;
                btn.style.opacity = result.onShift ? '1' : '0.4';
                btn.style.cursor = result.onShift ? 'pointer' : 'not-allowed';
                btn.title = result.onShift ? '' : 'Not available outside your shift hours';
            });
        }, 50);
    }

    // ============================================================
    // INITIAL LOAD
    // ============================================================
    loadDashboard();
    checkShiftStatus();

})();
