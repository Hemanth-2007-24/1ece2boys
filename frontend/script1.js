document.addEventListener('DOMContentLoaded', () => {
    
    // 1. UI: HEX GRID BACKGROUND
    const hexGrid = document.querySelector('.hex-grid');
    if (hexGrid) {
        for (let i = 0; i < 40; i++) {
            const hex = document.createElement('div');
            hex.className = 'hex';
            hexGrid.appendChild(hex);
        }
    }

    // 2. UI: MODAL CONTROLS
    const modalOverlay = document.getElementById('modal-overlay');
    const loginSection = document.getElementById('modal-login');
    const signupSection = document.getElementById('modal-signup');

    window.showModal = function(type) {
        modalOverlay.style.display = 'flex';
        if (type === 'login') {
            loginSection.style.display = 'block';
            signupSection.style.display = 'none';
        } else {
            loginSection.style.display = 'none';
            signupSection.style.display = 'block';
        }
    };

    window.closeModal = function() {
        modalOverlay.style.display = 'none';
    };

    // 3. API: SIGNUP LOGIC
    const signupBtn = signupSection.querySelector('.btn-primary');
    signupBtn.onclick = async () => {
        const fullName = signupSection.querySelector('input[placeholder="Full Name"]').value;
        const email = signupSection.querySelector('input[placeholder="Email"]').value;
        const password = signupSection.querySelector('input[placeholder="Password"]').value;

        if (!fullName || !email || !password) return alert("Fill all fields");

        try {
            const res = await fetch('/api/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password })
            });
            const data = await res.json();
            if (res.ok) {
                alert("Signup successful! Now please login.");
                showModal('login');
            } else {
                alert(data.error || "Signup failed");
            }
        } catch (err) {
            alert("Connection error. Check console.");
        }
    };

    // 4. API: LOGIN LOGIC (With Profile Redirect)
    const loginBtn = loginSection.querySelector('.btn-primary');
    loginBtn.onclick = async () => {
        const email = loginSection.querySelector('input[placeholder="Email"]').value;
        const password = loginSection.querySelector('input[placeholder="Password"]').value;

        if (!email || !password) return alert("Enter email and password");

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (res.ok) {
                // Save token to localStorage
                localStorage.setItem('token', data.token);
                // REDIRECT TO PROFILE PAGE
                window.location.href = 'profile.html';
            } else {
                alert(data.error || "Login Error");
            }
        } catch (err) {
            console.error("Login Error:", err);
            alert("Server connection failed.");
        }
    };

    // 5. NAVBAR UPDATE (If logged in)
    const token = localStorage.getItem('token');
    if (token) {
        const navLinks = document.querySelector('.nav-links');
        if (navLinks) {
            navLinks.innerHTML = `
                <a href="#features">AI</a>
                <a href="#arduino">Arduino</a>
                <button class="btn-primary" onclick="window.location.href='profile.html'">Dashboard</button>
                <button class="btn-outline" onclick="localStorage.removeItem('token'); location.reload();">Logout</button>
            `;
        }
    }
});