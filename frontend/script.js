/**
 * script1.js - Frontend Logic for I-ECE2-Boys
 */

// 1. UPDATE THIS TO YOUR BACKEND WEB SERVICE URL (NO SLASH AT THE END)
const BACKEND_URL = "https://ece2boys-1.onrender.com"; 

document.addEventListener('DOMContentLoaded', () => {
    
    // --- 2. AUTH CHECK: DYNAMIC NAVBAR ---
    const navLinksContainer = document.getElementById('nav-links');
    const heroBtn = document.getElementById('hero-action-btn');
    const token = localStorage.getItem('token');

    if (token) {
        // Replace Login/Signup with Profile/Logout
        navLinksContainer.innerHTML = `
            <a href="#features">Features</a>
            <button class="btn-primary" onclick="window.location.href='profile.html'">
                <i class="fa-solid fa-user"></i> Profile
            </button>
            <button class="btn-outline" onclick="logout()">Logout</button>
        `;

        // Change Hero button to go to Dashboard
        if (heroBtn) {
            heroBtn.innerText = "Go to Dashboard";
            heroBtn.onclick = () => window.location.href = 'profile.html';
        }
    }

    // --- 3. UI: HEX GRID BACKGROUND ---
    const hexGrid = document.querySelector('.hex-grid');
    if (hexGrid) {
        for (let i = 0; i < 40; i++) {
            const hex = document.createElement('div');
            hex.className = 'hex';
            hexGrid.appendChild(hex);
        }
    }

    // --- 4. MODAL LOGIC ---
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

    modalOverlay.addEventListener('click', closeModal);

    // --- 5. API: SIGNUP LOGIC ---
    const signupBtn = document.getElementById('signup-submit-btn');
    signupBtn.onclick = async () => {
        const fullName = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value.trim();

        if (!fullName || !email || !password) return alert("Please fill all fields");

        signupBtn.innerText = "Creating...";
        signupBtn.disabled = true;

        try {
            const res = await fetch(`${BACKEND_URL}/api/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password })
            });
            const data = await res.json();

            if (res.ok) {
                alert("Signup Success! Please login.");
                showModal('login');
            } else {
                alert("Signup Failed: " + (data.error || "Unknown error"));
            }
        } catch (err) {
            alert("Connection Error. Check if backend is awake (it takes 50s to start).");
        } finally {
            signupBtn.innerText = "Create Account";
            signupBtn.disabled = false;
        }
    };

    // --- 6. API: LOGIN LOGIC ---
    const loginBtn = document.getElementById('login-submit-btn');
    loginBtn.onclick = async () => {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value.trim();

        if (!email || !password) return alert("Enter email and password");

        loginBtn.innerText = "Verifying...";
        loginBtn.disabled = true;

        try {
            const res = await fetch(`${BACKEND_URL}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (res.ok) {
                localStorage.setItem('token', data.token);
                window.location.href = 'profile.html'; // Redirect
            } else {
                alert("Login Error: " + (data.error || "Invalid Credentials"));
            }
        } catch (err) {
            alert("Connection Error. Backend might be sleeping.");
        } finally {
            loginBtn.innerText = "Login";
            loginBtn.disabled = false;
        }
    };

    // --- 7. LOGOUT LOGIC ---
    window.logout = function() {
        localStorage.removeItem('token');
        window.location.reload(); // Refresh to reset navbar
    };
});