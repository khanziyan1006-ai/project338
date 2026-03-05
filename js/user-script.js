/* ============================================================
   Blood Bank — User Dashboard Script
   ============================================================ */

(function () {
    'use strict';

    var KEYS = {
        stock: 'bb_stock', users: 'bb_users',
        requests: 'bb_requests', appointments: 'bb_appointments',
        session: 'bb_session', nextId: 'bb_nextId'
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
    if (!session || session.role !== 'user') {
        window.location.href = 'index.html';
        return;
    }

    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    document.getElementById('userName').textContent = session.name || 'User';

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
    var sectionTitles = { dashboard: 'My Dashboard', request: 'Request Blood', donate: 'Donate Blood', history: 'My History' };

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
        else if (name === 'history') loadHistory('requests');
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
        var userId = session.id;
        var requests = get(KEYS.requests).filter(function (r) { return r.userId === userId; });
        var appointments = get(KEYS.appointments).filter(function (a) { return a.userId === userId; });

        document.getElementById('statRequests').textContent = requests.length;
        document.getElementById('statDonations').textContent = appointments.length;
        document.getElementById('statPending').textContent = requests.filter(function (r) { return r.status === 'Pending'; }).length
            + appointments.filter(function (a) { return a.status === 'Pending'; }).length;
        document.getElementById('statApproved').textContent = requests.filter(function (r) { return r.status === 'Approved' || r.status === 'Fulfilled'; }).length
            + appointments.filter(function (a) { return a.status === 'Approved'; }).length;

        // Recent requests
        var reqList = document.getElementById('recentRequestsList');
        var recentReqs = requests.slice(-3).reverse();
        if (recentReqs.length === 0) {
            reqList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:1rem;">No requests yet.</p>';
        } else {
            reqList.innerHTML = '';
            recentReqs.forEach(function (r) {
                var sc = r.status === 'Approved' || r.status === 'Fulfilled' ? 'status-approved' : r.status === 'Rejected' ? 'status-rejected' : 'status-pending';
                reqList.innerHTML += '<div class="recent-donor-item">' +
                    '<span class="blood-badge">' + escapeHtml(r.bloodGroup) + '</span>' +
                    '<div class="recent-donor-info"><div class="name">' + escapeHtml(r.bloodGroup) + ' — ' + r.units + ' unit(s)</div>' +
                    '<div class="details">' + escapeHtml(r.urgency) + ' &bull; ' + (r.date || '') + '</div></div>' +
                    '<span class="status-badge ' + sc + '">' + escapeHtml(r.status) + '</span></div>';
            });
        }

        // Recent donations
        var donList = document.getElementById('recentDonationsList');
        var recentDon = appointments.slice(-3).reverse();
        if (recentDon.length === 0) {
            donList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:1rem;">No donations yet.</p>';
        } else {
            donList.innerHTML = '';
            recentDon.forEach(function (a) {
                var sc = a.status === 'Approved' ? 'status-approved' : a.status === 'Rejected' ? 'status-rejected' : 'status-pending';
                donList.innerHTML += '<div class="recent-donor-item">' +
                    '<span class="blood-badge">' + escapeHtml(a.bloodGroup) + '</span>' +
                    '<div class="recent-donor-info"><div class="name">' + escapeHtml(a.bloodGroup) + ' — ' + a.units + ' unit(s)</div>' +
                    '<div class="details">' + escapeHtml(a.appointmentDate) + ' &bull; ' + escapeHtml(a.timeSlot) + '</div></div>' +
                    '<span class="status-badge ' + sc + '">' + escapeHtml(a.status) + '</span></div>';
            });
        }
    }

    // ============================================================
    // REQUEST BLOOD
    // ============================================================
    document.getElementById('requestForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var bloodGroup = document.getElementById('reqBloodGroup').value;
        var units = parseInt(document.getElementById('reqUnits').value);
        var reason = document.getElementById('reqReason').value.trim();
        var urgency = document.getElementById('reqUrgency').value;

        if (!bloodGroup || !units || !reason) { showToast('Please fill all required fields.', 'error'); return; }

        // Check stock availability info
        var stocks = get(KEYS.stock);
        var stockInfo = null;
        for (var i = 0; i < stocks.length; i++) {
            if (stocks[i].bloodGroup === bloodGroup) { stockInfo = stocks[i]; break; }
        }

        var requests = get(KEYS.requests);
        var newReq = {
            id: getNextId(), userId: session.id, userName: session.name,
            bloodGroup: bloodGroup, units: units, reason: reason, urgency: urgency,
            status: 'Pending', date: new Date().toISOString().split('T')[0]
        };
        requests.push(newReq);
        save(KEYS.requests, requests);

        var stockMsg = stockInfo && stockInfo.unitsAvailable >= units
            ? ' Blood is available in stock.'
            : ' Note: current stock may be limited.';
        showToast('Blood request submitted successfully!' + stockMsg, 'success');
        document.getElementById('requestForm').reset();
    });

    // ============================================================
    // DONATE BLOOD
    // ============================================================
    // Pre-fill blood group from session
    var donateBloodGroupEl = document.getElementById('donateBloodGroup');
    if (donateBloodGroupEl && session.bloodGroup) {
        donateBloodGroupEl.value = session.bloodGroup;
    }

    document.getElementById('donateForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var units = parseInt(document.getElementById('donateUnits').value);
        var date = document.getElementById('donateDate').value;
        var time = document.getElementById('donateTime').value;
        var notes = document.getElementById('donateNotes').value.trim();

        if (!units || !date || !time) { showToast('Please fill all required fields.', 'error'); return; }

        var today = new Date();
        var selectedDate = new Date(date);
        if (selectedDate <= today) { showToast('Please select a future date for your appointment.', 'error'); return; }

        var appointments = get(KEYS.appointments);
        var newApt = {
            id: getNextId(), userId: session.id, userName: session.name,
            bloodGroup: session.bloodGroup || 'Unknown',
            units: units, appointmentDate: date, timeSlot: time, notes: notes,
            status: 'Pending', submittedAt: new Date().toISOString().split('T')[0]
        };
        appointments.push(newApt);
        save(KEYS.appointments, appointments);

        showToast('Donation appointment scheduled! Awaiting staff approval.', 'success');
        document.getElementById('donateForm').reset();
        if (donateBloodGroupEl && session.bloodGroup) donateBloodGroupEl.value = session.bloodGroup;
    });

    // ============================================================
    // HISTORY
    // ============================================================
    var historyTabs = document.querySelectorAll('.history-tab');
    historyTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            historyTabs.forEach(function (t) { t.classList.remove('active'); });
            tab.classList.add('active');
            loadHistory(tab.dataset.type);
        });
    });

    function loadHistory(type) {
        var reqsCard = document.getElementById('historyRequestsCard');
        var donsCard = document.getElementById('historyDonationsCard');

        if (type === 'requests') {
            reqsCard.style.display = 'block';
            donsCard.style.display = 'none';
            loadRequestsHistory();
        } else {
            reqsCard.style.display = 'none';
            donsCard.style.display = 'block';
            loadDonationsHistory();
        }
    }

    function loadRequestsHistory() {
        var userId = session.id;
        var requests = get(KEYS.requests).filter(function (r) { return r.userId === userId; });
        var tbody = document.getElementById('historyRequestsBody');
        var empty = document.getElementById('historyRequestsEmpty');
        tbody.innerHTML = '';
        if (requests.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        requests.slice().reverse().forEach(function (r) {
            var sc = r.status === 'Approved' || r.status === 'Fulfilled' ? 'status-approved' : r.status === 'Rejected' ? 'status-rejected' : 'status-pending';
            tbody.innerHTML += '<tr>' +
                '<td>#' + r.id + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(r.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(r.units) + '</td>' +
                '<td>' + escapeHtml(r.urgency) + '</td>' +
                '<td>' + escapeHtml(r.date) + '</td>' +
                '<td><span class="status-badge ' + sc + '">' + escapeHtml(r.status) + '</span></td></tr>';
        });
    }

    function loadDonationsHistory() {
        var userId = session.id;
        var apts = get(KEYS.appointments).filter(function (a) { return a.userId === userId; });
        var tbody = document.getElementById('historyDonationsBody');
        var empty = document.getElementById('historyDonationsEmpty');
        tbody.innerHTML = '';
        if (apts.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        apts.slice().reverse().forEach(function (a) {
            var sc = a.status === 'Approved' ? 'status-approved' : a.status === 'Rejected' ? 'status-rejected' : 'status-pending';
            tbody.innerHTML += '<tr>' +
                '<td>#' + a.id + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(a.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(a.units) + '</td>' +
                '<td>' + escapeHtml(a.appointmentDate) + '</td>' +
                '<td>' + escapeHtml(a.timeSlot) + '</td>' +
                '<td><span class="status-badge ' + sc + '">' + escapeHtml(a.status) + '</span></td></tr>';
        });
    }

    // ============================================================
    // INITIAL LOAD
    // ============================================================
    loadDashboard();

})();
