/* ============================================================
   Blood Bank Management System — Frontend-Only (localStorage)
   Role-Based: User | Staff | Admin
   ============================================================ */

(function () {
    'use strict';

    // ============================================================
    // DATA STORE KEYS
    // ============================================================
    var KEYS = {
        donors: 'bb_donors',
        stock: 'bb_stock',
        users: 'bb_users',
        staff: 'bb_staff',
        requests: 'bb_requests',
        appointments: 'bb_appointments',
        session: 'bb_session',
        nextId: 'bb_nextId'
    };

    // ============================================================
    // DEFAULT DATA
    // ============================================================
    var DEFAULT_STOCK = [
        { bloodGroup: 'A+', unitsAvailable: 10 },
        { bloodGroup: 'A-', unitsAvailable: 5 },
        { bloodGroup: 'B+', unitsAvailable: 12 },
        { bloodGroup: 'B-', unitsAvailable: 3 },
        { bloodGroup: 'AB+', unitsAvailable: 7 },
        { bloodGroup: 'AB-', unitsAvailable: 2 },
        { bloodGroup: 'O+', unitsAvailable: 15 },
        { bloodGroup: 'O-', unitsAvailable: 8 }
    ];

    var DEFAULT_STAFF = [
        { id: 1, username: 'staff1', password: 'staff123', name: 'Dr. Anjali Mehra', department: 'Blood Bank', phone: '9876500001', email: 'anjali@bloodbank.com' },
        { id: 2, username: 'staff2', password: 'staff123', name: 'Ramesh Verma', department: 'Collection', phone: '9876500002', email: 'ramesh@bloodbank.com' }
    ];

    function initData() {
        if (!localStorage.getItem(KEYS.stock)) {
            localStorage.setItem(KEYS.stock, JSON.stringify(DEFAULT_STOCK));
        }
        if (!localStorage.getItem(KEYS.users)) {
            localStorage.setItem(KEYS.users, JSON.stringify([]));
        }
        if (!localStorage.getItem(KEYS.staff)) {
            localStorage.setItem(KEYS.staff, JSON.stringify(DEFAULT_STAFF));
        }
        if (!localStorage.getItem(KEYS.requests)) {
            localStorage.setItem(KEYS.requests, JSON.stringify([]));
        }
        if (!localStorage.getItem(KEYS.appointments)) {
            localStorage.setItem(KEYS.appointments, JSON.stringify([]));
        }
        if (!localStorage.getItem(KEYS.nextId)) {
            localStorage.setItem(KEYS.nextId, '10');
        }
        // Legacy donors migration
        if (!localStorage.getItem(KEYS.donors)) {
            localStorage.setItem(KEYS.donors, JSON.stringify([]));
        }
    }

    // Storage helpers
    function get(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
    function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
    function getNextId() {
        var id = parseInt(localStorage.getItem(KEYS.nextId) || '10');
        localStorage.setItem(KEYS.nextId, String(id + 1));
        return id;
    }
    function getSession() { try { return JSON.parse(localStorage.getItem(KEYS.session) || 'null'); } catch (e) { return null; } }
    function setSession(obj) { localStorage.setItem(KEYS.session, JSON.stringify(obj)); }
    function clearSession() { localStorage.removeItem(KEYS.session); }

    initData();

    // ============================================================
    // HELPERS
    // ============================================================
    function escapeHtml(str) {
        if (str == null) return '';
        var d = document.createElement('div');
        d.textContent = String(str);
        return d.innerHTML;
    }

    // ============================================================
    // LOGIN PAGE
    // ============================================================
    var loginForm = document.getElementById('loginForm');
    if (!loginForm) return; // not on login page

    var currentRole = 'user';

    // --- Role tab switching ---
    var roleTabs = document.querySelectorAll('.role-tab');
    roleTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            roleTabs.forEach(function (t) { t.classList.remove('active'); });
            tab.classList.add('active');
            currentRole = tab.dataset.role;
            updateLoginUI(currentRole);
        });
    });

    function updateLoginUI(role) {
        var emailGroup = document.getElementById('loginEmailGroup');
        var usernameGroup = document.getElementById('loginUsernameGroup');
        var loginToggle = document.getElementById('loginToggle');
        var registerForm = document.getElementById('registerForm');
        var footerCreds = document.getElementById('footerCredentials');
        var subtitle = document.getElementById('loginSubtitle');
        var icon = document.getElementById('loginRoleIcon');

        // Reset
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';

        if (role === 'user') {
            emailGroup.style.display = 'block';
            usernameGroup.style.display = 'none';
            loginToggle.style.display = 'block';
            footerCreds.textContent = 'New users can register for free';
            subtitle.textContent = 'User Portal';
            icon.style.background = 'linear-gradient(135deg, #6366f1, #4f46e5)';
        } else if (role === 'staff') {
            emailGroup.style.display = 'none';
            usernameGroup.style.display = 'block';
            loginToggle.style.display = 'none';
            footerCreds.textContent = '';
            subtitle.textContent = 'Staff Portal';
            icon.style.background = 'linear-gradient(135deg, #06b6d4, #0891b2)';
        } else if (role === 'admin') {
            emailGroup.style.display = 'none';
            usernameGroup.style.display = 'block';
            loginToggle.style.display = 'none';
            footerCreds.textContent = '';
            subtitle.textContent = 'Admin Panel';
            icon.style.background = 'linear-gradient(135deg, #ef4444, #b91c1c)';
        }
    }

    // Initialize UI for default role
    updateLoginUI('user');

    // --- Register toggle ---
    var showRegister = document.getElementById('showRegister');
    var showLogin = document.getElementById('showLogin');
    var registerForm = document.getElementById('registerForm');

    if (showRegister) {
        showRegister.addEventListener('click', function (e) {
            e.preventDefault();
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
        });
    }
    if (showLogin) {
        showLogin.addEventListener('click', function (e) {
            e.preventDefault();
            registerForm.style.display = 'none';
            loginForm.style.display = 'block';
        });
    }

    // --- Real-time: strip non-letter characters from Name & City ---
    var regNameEl = document.getElementById('regName');
    var regCityEl = document.getElementById('regCity');
    if (regNameEl) {
        regNameEl.addEventListener('input', function () {
            this.value = this.value.replace(/[^a-zA-Z\s]/g, '');
        });
    }
    if (regCityEl) {
        regCityEl.addEventListener('input', function () {
            this.value = this.value.replace(/[^a-zA-Z\s]/g, '');
        });
    }

    // --- Login submit ---
    loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var errorEl = document.getElementById('loginError');
        var btn = document.getElementById('loginBtn');
        var btnText = btn.querySelector('.btn-text');
        var btnLoader = btn.querySelector('.btn-loader');

        errorEl.style.display = 'none';
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-flex';
        btn.disabled = true;

        var password = document.getElementById('password').value.trim();

        setTimeout(function () {
            var session = null;

            if (currentRole === 'user') {
                var email = document.getElementById('loginEmail').value.trim().toLowerCase();
                if (!email) {
                    showLoginError(errorEl, btn, btnText, btnLoader, 'Please enter your email.');
                    return;
                }
                var users = get(KEYS.users);
                var found = null;
                for (var i = 0; i < users.length; i++) {
                    if (users[i].email.toLowerCase() === email && users[i].password === password) {
                        found = users[i]; break;
                    }
                }
                if (found) {
                    session = { role: 'user', id: found.id, name: found.name, email: found.email, bloodGroup: found.bloodGroup };
                } else {
                    showLoginError(errorEl, btn, btnText, btnLoader, 'Invalid email or password.');
                    return;
                }
            } else if (currentRole === 'staff') {
                var uname = document.getElementById('username').value.trim();
                var staffList = get(KEYS.staff);
                var foundStaff = null;
                for (var i = 0; i < staffList.length; i++) {
                    if (staffList[i].username === uname && staffList[i].password === password) {
                        foundStaff = staffList[i]; break;
                    }
                }
                if (foundStaff) {
                    session = { role: 'staff', id: foundStaff.id, name: foundStaff.name, username: foundStaff.username };
                } else {
                    showLoginError(errorEl, btn, btnText, btnLoader, 'Invalid username or password.');
                    return;
                }
            } else if (currentRole === 'admin') {
                var uname = document.getElementById('username').value.trim();
                if (uname === 'admin' && password === 'admin123') {
                    session = { role: 'admin', name: 'Administrator', username: 'admin' };
                } else {
                    showLoginError(errorEl, btn, btnText, btnLoader, 'Invalid admin credentials.');
                    return;
                }
            }

            if (session) {
                setSession(session);
                var card = document.querySelector('.login-card');
                card.style.transform = 'scale(0.95)';
                card.style.opacity = '0';
                setTimeout(function () {
                    if (session.role === 'admin') window.location.href = 'dashboard.html';
                    else if (session.role === 'staff') window.location.href = 'staff-dashboard.html';
                    else window.location.href = 'user-dashboard.html';
                }, 400);
            }
        }, 600);
    });

    function showLoginError(errorEl, btn, btnText, btnLoader, msg) {
        errorEl.textContent = msg;
        errorEl.style.display = 'block';
        btnText.style.display = 'inline';
        btnLoader.style.display = 'none';
        btn.disabled = false;
    }

    // --- Register submit ---
    registerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var errorEl = document.getElementById('registerError');
        var btn = document.getElementById('registerBtn');
        var btnText = btn.querySelector('.btn-text');
        var btnLoader = btn.querySelector('.btn-loader');

        errorEl.style.display = 'none';
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-flex';
        btn.disabled = true;

        var name = document.getElementById('regName').value.trim();
        var age = parseInt(document.getElementById('regAge').value);
        var email = document.getElementById('regEmail').value.trim().toLowerCase();
        var phone = document.getElementById('regPhone').value.trim();
        var bloodGroup = document.getElementById('regBloodGroup').value;
        var city = document.getElementById('regCity').value.trim();
        var password = document.getElementById('regPassword').value;

        setTimeout(function () {
            // Name: letters and spaces only
            if (!name || !/^[a-zA-Z\s]+$/.test(name)) {
                errorEl.textContent = 'Full Name must contain only letters and spaces.';
                errorEl.style.display = 'block';
                btnText.style.display = 'inline';
                btnLoader.style.display = 'none';
                btn.disabled = false;
                return;
            }
            // City: letters and spaces only
            if (!city || !/^[a-zA-Z\s]+$/.test(city)) {
                errorEl.textContent = 'City must contain only letters and spaces.';
                errorEl.style.display = 'block';
                btnText.style.display = 'inline';
                btnLoader.style.display = 'none';
                btn.disabled = false;
                return;
            }
            var users = get(KEYS.users);
            for (var i = 0; i < users.length; i++) {
                if (users[i].email.toLowerCase() === email) {
                    errorEl.textContent = 'An account with this email already exists.';
                    errorEl.style.display = 'block';
                    btnText.style.display = 'inline';
                    btnLoader.style.display = 'none';
                    btn.disabled = false;
                    return;
                }
            }
            if (!/^\d{10}$/.test(phone)) {
                errorEl.textContent = 'Phone must be exactly 10 digits.';
                errorEl.style.display = 'block';
                btnText.style.display = 'inline';
                btnLoader.style.display = 'none';
                btn.disabled = false;
                return;
            }
            var newUser = {
                id: getNextId(),
                name: name, age: age, email: email,
                phone: phone, bloodGroup: bloodGroup,
                city: city, password: password,
                createdAt: new Date().toISOString().split('T')[0]
            };
            users.push(newUser);
            save(KEYS.users, users);

            var session = { role: 'user', id: newUser.id, name: newUser.name, email: newUser.email, bloodGroup: newUser.bloodGroup };
            setSession(session);
            var card = document.querySelector('.login-card');
            card.style.transform = 'scale(0.95)';
            card.style.opacity = '0';
            setTimeout(function () { window.location.href = 'user-dashboard.html'; }, 400);
        }, 700);
    });

})();
