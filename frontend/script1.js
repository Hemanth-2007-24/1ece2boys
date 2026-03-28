// 1. SET YOUR BACKEND URL HERE
// Change this to the URL of your Render Web Service (not the static site)
const BACKEND_URL = "https://oneece2boys.onrender.com"; 

document.addEventListener('DOMContentLoaded', () => {
    
    // UI: Hex grid background
    const hexGrid = document.querySelector('.hex-grid');
    if (hexGrid) {
        for (let i = 0; i < 40; i++) {
            const hex = document.createElement('div');
            hex.className = 'hex';
            hexGrid.appendChild(hex);
        }
    }

    // UI: Modal controls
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

    // --- SIGNUP LOGIC ---
    const signupBtn = signupSection.querySelector('.btn-primary');
    signupBtn.onclick = async () => {
        const fullName = signupSection.querySelector('input[placeholder="Full Name"]').value;
        const email = signupSection.querySelector('input[placeholder="Email"]').value;
        const password = signupSection.querySelector('input[placeholder="Password"]').value;

        try {
            const res = await fetch(`${BACKEND_URL}/api/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password })
            });
            const data = await res.json();
            if (res.ok) {
                alert("Signup Success! Now please login.");
                showModal('login');
            } else {
                alert("Signup Error: " + data.error);
            }
        } catch (err) {
            console.error("Signup Fetch Error:", err);
            alert("Connection Error. Check if backend is awake.");
        }
    };

    // --- LOGIN LOGIC ---
    const loginBtn = loginSection.querySelector('.btn-primary');
    loginBtn.onclick = async () => {
        const email = loginSection.querySelector('input[placeholder="Email"]').value;
        const password = loginSection.querySelector('input[placeholder="Password"]').value;

        try {
            const res = await fetch(`${BACKEND_URL}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (res.ok) {
                // Success: Save token and Redirect
                localStorage.setItem('token', data.token);
                window.location.href = 'profile.html';
            } else {
                alert("Login Error: " + data.error);
            }
        } catch (err) {
            console.error("Login Error:", err);
            alert("Failed to connect to backend server.");
        }
    };
});