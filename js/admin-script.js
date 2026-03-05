/* ============================================================
   Blood Bank — Admin Dashboard Script (Role-based)
   ============================================================ */

(function () {
    'use strict';

    var KEYS = {
        donors: 'bb_donors', stock: 'bb_stock', users: 'bb_users',
        staff: 'bb_staff', requests: 'bb_requests', appointments: 'bb_appointments',
        session: 'bb_session', nextId: 'bb_nextId', shifts: 'bb_shifts'
    };

    function get(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
    function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
    function getSession() { try { return JSON.parse(localStorage.getItem(KEYS.session) || 'null'); } catch (e) { return null; } }
    function getNextId() {
        var id = parseInt(localStorage.getItem(KEYS.nextId) || '100');
        localStorage.setItem(KEYS.nextId, String(id + 1));
        return id;
    }

    // Init defaults if missing
    if (!localStorage.getItem(KEYS.stock)) {
        save(KEYS.stock, [
            { bloodGroup: 'A+', unitsAvailable: 10 }, { bloodGroup: 'A-', unitsAvailable: 5 },
            { bloodGroup: 'B+', unitsAvailable: 12 }, { bloodGroup: 'B-', unitsAvailable: 3 },
            { bloodGroup: 'AB+', unitsAvailable: 7 }, { bloodGroup: 'AB-', unitsAvailable: 2 },
            { bloodGroup: 'O+', unitsAvailable: 15 }, { bloodGroup: 'O-', unitsAvailable: 8 }
        ]);
    }
    if (!localStorage.getItem(KEYS.donors)) save(KEYS.donors, []);
    if (!localStorage.getItem(KEYS.users)) save(KEYS.users, []);
    if (!localStorage.getItem(KEYS.staff)) {
        save(KEYS.staff, [
            { id: 1, username: 'staff1', password: 'staff123', name: 'Dr. Anjali Mehra', department: 'Blood Bank', phone: '9876500001', email: 'anjali@bloodbank.com' },
            { id: 2, username: 'staff2', password: 'staff123', name: 'Ramesh Verma', department: 'Collection', phone: '9876500002', email: 'ramesh@bloodbank.com' }
        ]);
    }
    if (!localStorage.getItem(KEYS.requests)) save(KEYS.requests, []);
    if (!localStorage.getItem(KEYS.appointments)) save(KEYS.appointments, []);

    // Auth guard — support both old 'admin' string and new session object
    var session = getSession();
    var isAdmin = (session && session.role === 'admin') || localStorage.getItem('bb_loggedIn') === 'admin';
    if (!isAdmin) { window.location.href = 'index.html'; return; }

    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    var adminName = document.getElementById('adminName');
    if (adminName) adminName.textContent = 'Admin';

    var deleteTargetId = null;

    function escapeHtml(str) {
        if (str == null) return '';
        var d = document.createElement('div');
        d.textContent = String(str);
        return d.innerHTML;
    }

    // ============================================================
    // Toast
    // ============================================================
    function showToast(message, type) {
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
            '<span class="toast-message">' + escapeHtml(message) + '</span>' +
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
        dashboard: 'Dashboard', donors: 'Donor Management',
        stock: 'Stock Management', search: 'Search Blood',
        users: 'User Management', staff: 'Staff Management'
    };

    navItems.forEach(function (item) {
        item.addEventListener('click', function (e) { e.preventDefault(); switchSection(item.dataset.section); });
    });

    function switchSection(name) {
        navItems.forEach(function (n) { n.classList.remove('active'); });
        sections.forEach(function (s) { s.classList.remove('active'); });
        var navEl = document.querySelector('[data-section="' + name + '"]');
        var secEl = document.getElementById('section' + capitalize(name));
        if (navEl) navEl.classList.add('active');
        if (secEl) { secEl.classList.add('active'); secEl.style.animation = 'none'; secEl.offsetHeight; secEl.style.animation = ''; }
        if (pageTitle) pageTitle.textContent = sectionTitles[name] || 'Dashboard';
        if (name === 'dashboard') loadDashboard();
        else if (name === 'donors') loadDonors();
        else if (name === 'stock') loadStock();
        else if (name === 'users') loadUsers();
        else if (name === 'staff') loadStaff();
        sidebar.classList.remove('open');
    }

    function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    var mobileToggle = document.getElementById('mobileToggle');
    if (mobileToggle) { mobileToggle.addEventListener('click', function () { sidebar.classList.toggle('open'); }); }

    document.getElementById('logoutBtn').addEventListener('click', function () {
        localStorage.removeItem(KEYS.session);
        localStorage.removeItem('bb_loggedIn');
        window.location.href = 'index.html';
    });

    loadDashboard();

    // ============================================================
    // DASHBOARD
    // ============================================================
    function loadDashboard() {
        var donors = get(KEYS.donors);
        var stocks = get(KEYS.stock);
        var users = get(KEYS.users);

        document.getElementById('statDonors').textContent = donors.length + users.length;
        document.getElementById('statGroups').textContent = stocks.length;

        var totalUnits = 0, criticalCount = 0;
        for (var i = 0; i < stocks.length; i++) {
            totalUnits += stocks[i].unitsAvailable;
            if (stocks[i].unitsAvailable <= 5) criticalCount++;
        }
        document.getElementById('statUnits').textContent = totalUnits;
        document.getElementById('statCritical').textContent = criticalCount;

        var maxUnits = 1;
        for (var i = 0; i < stocks.length; i++) { if (stocks[i].unitsAvailable > maxUnits) maxUnits = stocks[i].unitsAvailable; }
        var barsContainer = document.getElementById('dashboardStockBars');
        barsContainer.innerHTML = '';
        for (var i = 0; i < stocks.length; i++) {
            var pct = Math.round((stocks[i].unitsAvailable / maxUnits) * 100);
            barsContainer.innerHTML += '<div class="stock-bar-item">' +
                '<span class="stock-bar-label">' + escapeHtml(stocks[i].bloodGroup) + '</span>' +
                '<div class="stock-bar-track"><div class="stock-bar-fill" style="width:' + pct + '%"></div></div>' +
                '<span class="stock-bar-value">' + stocks[i].unitsAvailable + ' u</span></div>';
        }

        var recentList = document.getElementById('recentDonorsList');
        recentList.innerHTML = '';
        var recentUsers = users.slice(-5).reverse();
        if (recentUsers.length === 0) {
            recentList.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:1rem;">No registered users yet.</p>';
        }
        var avatarColors = ['#6366f1', '#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b'];
        for (var i = 0; i < recentUsers.length; i++) {
            var u = recentUsers[i];
            var color = avatarColors[i % avatarColors.length];
            var initials = u.name.split(' ').map(function (w) { return w[0]; }).join('').substring(0, 2).toUpperCase();
            recentList.innerHTML += '<div class="recent-donor-item">' +
                '<div class="donor-avatar" style="background:' + color + '">' + initials + '</div>' +
                '<div class="recent-donor-info"><div class="name">' + escapeHtml(u.name) + '</div>' +
                '<div class="details">' + escapeHtml(u.city || '') + ' &bull; ' + (u.createdAt || '') + '</div></div>' +
                '<span class="blood-badge">' + escapeHtml(u.bloodGroup) + '</span></div>';
        }
    }

    // ============================================================
    // DONOR MANAGEMENT (legacy donors)
    // ============================================================
    function loadDonors() {
        var donors = get(KEYS.donors);
        var tbody = document.getElementById('donorsTableBody');
        var empty = document.getElementById('donorsEmpty');
        tbody.innerHTML = '';
        if (donors.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        for (var i = 0; i < donors.length; i++) {
            var d = donors[i];
            tbody.innerHTML += '<tr>' +
                '<td>' + d.id + '</td>' +
                '<td>' + escapeHtml(d.name) + '</td>' +
                '<td>' + d.age + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(d.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(d.city) + '</td>' +
                '<td>' + escapeHtml(d.phone) + '</td>' +
                '<td>' + (d.email ? escapeHtml(d.email) : '—') + '</td>' +
                '<td>' + (d.lastDonationDate || '—') + '</td>' +
                '<td class="actions">' +
                '<button class="btn-icon edit" onclick="window._editDonor(' + d.id + ')" title="Edit">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>' +
                '</button>' +
                '<button class="btn-icon delete" onclick="window._deleteDonor(' + d.id + ')" title="Delete">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                '</button></td></tr>';
        }
    }

    document.getElementById('addDonorBtn').addEventListener('click', function () {
        document.getElementById('donorModalTitle').textContent = 'Add New Donor';
        document.getElementById('donorForm').reset();
        document.getElementById('donorId').value = '';
        document.getElementById('saveDonorBtn').textContent = 'Save Donor';
        openModal('donorModal');
    });

    window._editDonor = function (id) {
        var donors = get(KEYS.donors);
        var donor = null;
        for (var i = 0; i < donors.length; i++) { if (donors[i].id === id) { donor = donors[i]; break; } }
        if (!donor) { showToast('Donor not found.', 'error'); return; }
        document.getElementById('donorModalTitle').textContent = 'Edit Donor';
        document.getElementById('donorId').value = donor.id;
        document.getElementById('donorName').value = donor.name;
        document.getElementById('donorAge').value = donor.age;
        document.getElementById('donorBloodGroup').value = donor.bloodGroup;
        document.getElementById('donorCity').value = donor.city;
        document.getElementById('donorPhone').value = donor.phone;
        document.getElementById('donorEmail').value = donor.email || '';
        document.getElementById('donorLastDonation').value = donor.lastDonationDate || '';
        document.getElementById('saveDonorBtn').textContent = 'Update Donor';
        openModal('donorModal');
    };

    window._deleteDonor = function (id) { deleteTargetId = id; openModal('deleteModal'); };

    document.getElementById('confirmDeleteBtn').addEventListener('click', function () {
        if (!deleteTargetId) return;
        var donors = get(KEYS.donors).filter(function (d) { return d.id !== deleteTargetId; });
        save(KEYS.donors, donors);
        showToast('Donor deleted successfully.', 'success');
        loadDonors();
        closeModal('deleteModal');
        deleteTargetId = null;
    });

    // Real-time: strip non-letter characters from donor Name & City fields
    var donorNameEl = document.getElementById('donorName');
    var donorCityEl = document.getElementById('donorCity');
    if (donorNameEl) { donorNameEl.addEventListener('input', function () { this.value = this.value.replace(/[^a-zA-Z\s.]/g, ''); }); }
    if (donorCityEl) { donorCityEl.addEventListener('input', function () { this.value = this.value.replace(/[^a-zA-Z\s]/g, ''); }); }

    document.getElementById('donorForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var id = document.getElementById('donorId').value;
        var name = document.getElementById('donorName').value.trim();
        var age = parseInt(document.getElementById('donorAge').value);
        var bloodGroup = document.getElementById('donorBloodGroup').value;
        var city = document.getElementById('donorCity').value.trim();
        var phone = document.getElementById('donorPhone').value.trim();
        var email = document.getElementById('donorEmail').value.trim();
        var lastDonationDate = document.getElementById('donorLastDonation').value;

        if (!name || !age || !bloodGroup || !city || !phone) { showToast('Please fill all required fields.', 'error'); return; }
        if (!/^[a-zA-Z\s.'-]+$/.test(name)) { showToast('Name must contain only letters and spaces.', 'error'); return; }
        if (!/^[a-zA-Z\s]+$/.test(city)) { showToast('City must contain only letters and spaces.', 'error'); return; }
        if (age < 18 || age > 65) { showToast('Age must be between 18 and 65.', 'error'); return; }
        if (!/^\d{10}$/.test(phone)) { showToast('Phone must be exactly 10 digits.', 'error'); return; }

        var donors = get(KEYS.donors);
        if (id) {
            for (var i = 0; i < donors.length; i++) {
                if (donors[i].id === parseInt(id)) {
                    donors[i].name = name; donors[i].age = age; donors[i].bloodGroup = bloodGroup;
                    donors[i].city = city; donors[i].phone = phone; donors[i].email = email;
                    donors[i].lastDonationDate = lastDonationDate; break;
                }
            }
            showToast('Donor updated successfully.', 'success');
        } else {
            donors.unshift({ id: getNextId(), name: name, age: age, bloodGroup: bloodGroup, city: city, phone: phone, email: email, lastDonationDate: lastDonationDate });
            showToast('Donor added successfully.', 'success');
        }
        save(KEYS.donors, donors);
        closeModal('donorModal');
        loadDonors();
    });

    // ============================================================
    // STOCK MANAGEMENT
    // ============================================================
    function loadStock() {
        var stocks = get(KEYS.stock);
        var grid = document.getElementById('stockGrid');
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
                '<div class="stock-card-label">Units Available</div>' +
                '<div class="stock-card-actions">' +
                '<button class="btn-stock increase" onclick="window._updateStock(\'' + escapeHtml(s.bloodGroup) + '\', \'increase\')">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Increase</button>' +
                '<button class="btn-stock decrease" onclick="window._updateStock(\'' + escapeHtml(s.bloodGroup) + '\', \'decrease\')">' +
                '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="5" y1="12" x2="19" y2="12"/></svg> Decrease</button>' +
                '</div></div>';
        }
    }

    window._updateStock = function (bloodGroup, action) {
        document.getElementById('stockModalTitle').textContent = (action === 'increase' ? 'Increase' : 'Decrease') + ' Stock — ' + bloodGroup;
        document.getElementById('stockBloodGroup').value = bloodGroup;
        document.getElementById('stockAction').value = action;
        document.getElementById('stockUnits').value = '';
        document.getElementById('saveStockBtn').textContent = action === 'increase' ? 'Add Units' : 'Remove Units';
        openModal('stockModal');
    };

    document.getElementById('stockForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var bloodGroup = document.getElementById('stockBloodGroup').value;
        var action = document.getElementById('stockAction').value;
        var units = parseInt(document.getElementById('stockUnits').value);
        if (!units || units <= 0) { showToast('Please enter valid units.', 'error'); return; }
        var stocks = get(KEYS.stock);
        for (var i = 0; i < stocks.length; i++) {
            if (stocks[i].bloodGroup === bloodGroup) {
                if (action === 'increase') {
                    stocks[i].unitsAvailable += units;
                    showToast('Stock increased by ' + units + ' for ' + bloodGroup + '.', 'success');
                } else {
                    if (stocks[i].unitsAvailable < units) { showToast('Insufficient stock. Current: ' + stocks[i].unitsAvailable, 'error'); return; }
                    stocks[i].unitsAvailable -= units;
                    showToast('Stock decreased by ' + units + ' for ' + bloodGroup + '.', 'success');
                }
                break;
            }
        }
        save(KEYS.stock, stocks);
        closeModal('stockModal');
        loadStock();
    });

    // ============================================================
    // SEARCH BLOOD
    // ============================================================
    document.getElementById('searchForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var bloodGroup = document.getElementById('searchBloodGroup').value;
        var location = document.getElementById('searchLocation').value.trim().toLowerCase();
        var donors = get(KEYS.donors);
        var users = get(KEYS.users);
        var all = donors.concat(users);
        var results = all.filter(function (d) {
            return (!bloodGroup || d.bloodGroup === bloodGroup) &&
                (!location || (d.city || '').toLowerCase().indexOf(location) !== -1);
        });
        var tbody = document.getElementById('searchResultsBody');
        var empty = document.getElementById('searchEmpty');
        var countEl = document.getElementById('searchResultCount');
        tbody.innerHTML = '';
        if (results.length === 0) {
            empty.style.display = 'block';
            empty.querySelector('p').textContent = 'No donors found.';
            countEl.textContent = '0 results'; return;
        }
        empty.style.display = 'none';
        countEl.textContent = results.length + ' result' + (results.length !== 1 ? 's' : '') + ' found';
        for (var i = 0; i < results.length; i++) {
            var d = results[i];
            tbody.innerHTML += '<tr>' +
                '<td>' + escapeHtml(d.name) + '</td>' +
                '<td>' + (d.age || '—') + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(d.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(d.city || '—') + '</td>' +
                '<td>' + escapeHtml(d.phone || '—') + '</td>' +
                '<td>' + (d.email ? escapeHtml(d.email) : '—') + '</td>' +
                '<td>' + (d.lastDonationDate || (d.createdAt ? 'Registered: ' + d.createdAt : '—')) + '</td></tr>';
        }
    });

    document.getElementById('clearSearchBtn').addEventListener('click', function () {
        document.getElementById('searchForm').reset();
        document.getElementById('searchResultsBody').innerHTML = '';
        document.getElementById('searchResultCount').textContent = '';
        var empty = document.getElementById('searchEmpty');
        empty.style.display = 'block';
        empty.querySelector('p').textContent = 'Use the filters above to search for blood donors.';
    });

    // ============================================================
    // USER MANAGEMENT
    // ============================================================
    function loadUsers() {
        var users = get(KEYS.users);
        var tbody = document.getElementById('usersTableBody');
        var empty = document.getElementById('usersEmpty');
        tbody.innerHTML = '';
        if (users.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        users.forEach(function (u) {
            tbody.innerHTML += '<tr>' +
                '<td>#' + u.id + '</td>' +
                '<td>' + escapeHtml(u.name) + '</td>' +
                '<td>' + escapeHtml(u.email) + '</td>' +
                '<td><span class="blood-badge">' + escapeHtml(u.bloodGroup) + '</span></td>' +
                '<td>' + escapeHtml(u.phone || '—') + '</td>' +
                '<td>' + escapeHtml(u.city || '—') + '</td>' +
                '<td>' + (u.createdAt || '—') + '</td>' +
                '<td class="actions"><button class="btn-icon delete" onclick="window._deleteUser(' + u.id + ')" title="Delete">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                '</button></td></tr>';
        });
    }

    window._deleteUser = function (id) {
        if (!confirm('Delete this user account?')) return;
        var users = get(KEYS.users).filter(function (u) { return u.id !== id; });
        save(KEYS.users, users);
        showToast('User deleted.', 'success');
        loadUsers();
    };

    // ============================================================
    // STAFF MANAGEMENT
    // ============================================================
    function getActiveShift(staffId) {
        var shifts = get(KEYS.shifts);
        var today = new Date().toISOString().slice(0, 10);
        for (var i = 0; i < shifts.length; i++) {
            var sh = shifts[i];
            if (sh.staffId === staffId && sh.startDate <= today && sh.endDate >= today) { return sh; }
        }
        return null;
    }

    function loadStaff() {
        var staffList = get(KEYS.staff);
        var tbody = document.getElementById('staffTableBody');
        var empty = document.getElementById('staffEmpty');
        tbody.innerHTML = '';
        if (staffList.length === 0) { empty.style.display = 'block'; return; }
        empty.style.display = 'none';
        staffList.forEach(function (s) {
            var shift = getActiveShift(s.id);
            var shiftBadge = shift
                ? '<span style="background:var(--primary,#6366f1);color:#fff;padding:2px 8px;border-radius:99px;font-size:0.75rem;font-weight:600;">' + escapeHtml(shift.shiftType) + '</span>'
                : '<span style="color:var(--text-muted,#94a3b8);font-size:0.85rem;">—</span>';
            tbody.innerHTML += '<tr>' +
                '<td>#' + s.id + '</td>' +
                '<td>' + escapeHtml(s.name) + '</td>' +
                '<td>' + escapeHtml(s.username) + '</td>' +
                '<td>' + escapeHtml(s.department || '—') + '</td>' +
                '<td>' + escapeHtml(s.phone || '—') + '</td>' +
                '<td>' + escapeHtml(s.email || '—') + '</td>' +
                '<td>' + shiftBadge + '</td>' +
                '<td class="actions">' +
                '<button class="btn-icon edit" onclick="window._assignShift(' + s.id + ')" title="Assign Shift" style="color:#6366f1;">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
                '</button>' +
                '<button class="btn-icon delete" onclick="window._deleteStaff(' + s.id + ')" title="Delete">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
                '</button></td></tr>';
        });
    }

    window._deleteStaff = function (id) {
        if (!confirm('Delete this staff account?')) return;
        var staffList = get(KEYS.staff).filter(function (s) { return s.id !== id; });
        save(KEYS.staff, staffList);
        // Also remove any shifts for this staff member
        var shifts = get(KEYS.shifts).filter(function (sh) { return sh.staffId !== id; });
        save(KEYS.shifts, shifts);
        showToast('Staff member removed.', 'success');
        loadStaff();
    };

    window._assignShift = function (id) {
        var staffList = get(KEYS.staff);
        var member = null;
        for (var i = 0; i < staffList.length; i++) { if (staffList[i].id === id) { member = staffList[i]; break; } }
        if (!member) return;
        document.getElementById('shiftModalTitle').textContent = 'Assign Shift — ' + member.name;
        document.getElementById('shiftStaffId').value = id;
        var existing = getActiveShift(id);
        var today = new Date().toISOString().slice(0, 10);
        document.getElementById('shiftType').value = existing ? existing.shiftType : '';
        document.getElementById('shiftStartDate').value = existing ? existing.startDate : today;
        document.getElementById('shiftEndDate').value = existing ? existing.endDate : today;
        openModal('shiftModal');
    };

    document.getElementById('shiftForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var staffId = parseInt(document.getElementById('shiftStaffId').value);
        var shiftType = document.getElementById('shiftType').value;
        var startDate = document.getElementById('shiftStartDate').value;
        var endDate = document.getElementById('shiftEndDate').value;
        if (!shiftType) { showToast('Please select a shift type.', 'error'); return; }
        if (endDate < startDate) { showToast('End date must be on or after start date.', 'error'); return; }
        // Remove existing shifts for this staff member, then add new (unless "None")
        var shifts = get(KEYS.shifts).filter(function (sh) { return sh.staffId !== staffId; });
        if (shiftType !== 'None') {
            shifts.push({ staffId: staffId, shiftType: shiftType, startDate: startDate, endDate: endDate });
            showToast('Shift assigned successfully!', 'success');
        } else {
            showToast('Shift removed.', 'info');
        }
        save(KEYS.shifts, shifts);
        closeModal('shiftModal');
        loadStaff();
    });

    document.getElementById('addStaffBtn').addEventListener('click', function () {
        document.getElementById('staffForm').reset();
        openModal('staffModal');
    });

    // Real-time: strip non-letter characters from staff Name field
    var staffNameEl2 = document.getElementById('staffName2');
    if (staffNameEl2) { staffNameEl2.addEventListener('input', function () { this.value = this.value.replace(/[^a-zA-Z\s.]/g, ''); }); }

    document.getElementById('staffForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var name = document.getElementById('staffName2').value.trim();
        var username = document.getElementById('staffUsername').value.trim();
        var password = document.getElementById('staffPassword').value;
        var department = document.getElementById('staffDepartment').value.trim();
        var phone = document.getElementById('staffPhone').value.trim();
        var email = document.getElementById('staffEmail').value.trim();

        if (!name || !username || !password) { showToast('Name, username and password are required.', 'error'); return; }
        if (!/^[a-zA-Z\s.'-]+$/.test(name)) { showToast('Staff Name must contain only letters and spaces.', 'error'); return; }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) { showToast('Username must contain only letters, numbers or underscore.', 'error'); return; }
        if (phone && !/^\d{10}$/.test(phone)) { showToast('Phone must be exactly 10 digits.', 'error'); return; }
        if (department && !/^[a-zA-Z\s]+$/.test(department)) { showToast('Department must contain only letters and spaces.', 'error'); return; }

        var staffList = get(KEYS.staff);
        for (var i = 0; i < staffList.length; i++) {
            if (staffList[i].username === username) { showToast('Username already exists.', 'error'); return; }
        }
        staffList.push({ id: getNextId(), name: name, username: username, password: password, department: department, phone: phone, email: email });
        save(KEYS.staff, staffList);
        showToast('Staff member added!', 'success');
        closeModal('staffModal');
        loadStaff();
    });

    // ============================================================
    // MODALS
    // ============================================================
    function openModal(id) { document.getElementById(id).classList.add('active'); }
    function closeModal(id) { document.getElementById(id).classList.remove('active'); }

    document.getElementById('closeDonorModal').addEventListener('click', function () { closeModal('donorModal'); });
    document.getElementById('cancelDonorBtn').addEventListener('click', function () { closeModal('donorModal'); });
    document.getElementById('closeStockModal').addEventListener('click', function () { closeModal('stockModal'); });
    document.getElementById('cancelStockBtn').addEventListener('click', function () { closeModal('stockModal'); });
    document.getElementById('closeDeleteModal').addEventListener('click', function () { closeModal('deleteModal'); });
    document.getElementById('cancelDeleteBtn').addEventListener('click', function () { closeModal('deleteModal'); });
    document.getElementById('closeStaffModal').addEventListener('click', function () { closeModal('staffModal'); });
    document.getElementById('cancelStaffBtn').addEventListener('click', function () { closeModal('staffModal'); });
    document.getElementById('closeShiftModal').addEventListener('click', function () { closeModal('shiftModal'); });
    document.getElementById('cancelShiftBtn').addEventListener('click', function () { closeModal('shiftModal'); });

    document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
        overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.classList.remove('active'); });
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(function (m) { m.classList.remove('active'); });
    });

})();
