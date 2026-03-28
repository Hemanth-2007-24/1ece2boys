/**
 * script1.js
 * Handles: Modal toggling, Hex-grid generation, and Backend API calls (Login/Signup)
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. GENERATE HEX GRID BACKGROUND (Visual Effect)
    const hexGrid = document.querySelector('.hex-grid');
    if (hexGrid) {
        for (let i = 0; i < 50; i++) {
            const hex = document.createElement('div');
            hex.className = 'hex';
            // Randomly position or let CSS grid handle it
            hexGrid.appendChild(hex);
        }
    }

    // 2. MODAL TOGGLE LOGIC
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

    // Close modal if clicking outside the white box
    window.onclick = function(event) {
        if (event.target === modalOverlay) {
            closeModal();
        }
    };

    // 3. BACKEND API: SIGNUP LOGIC
    const signupBtn = signupSection.querySelector('.btn-primary');
    signupBtn.addEventListener('click', async () => {
        const fullName = signupSection.querySelector('input[placeholder="Full Name"]').value;
        const email = signupSection.querySelector('input[placeholder="Email"]').value;
        const password = signupSection.querySelector('input[placeholder="Password"]').value;

        if (!fullName || !email || !password) {
            alert("Please fill in all fields.");
            return;
        }

        try {
            const response = await fetch('/api/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                alert("Account created successfully! Please login.");
                showModal('login');
            } else {
                alert(data.error || "Signup failed.");
            }
        } catch (error) {
            console.error("Signup Error:", error);
            alert("Connection error. Is the server running?");
        }
    });

    // 4. BACKEND API: LOGIN LOGIC
    const loginBtn = loginSection.querySelector('.btn-primary');
    loginBtn.addEventListener('click', async () => {
        const email = loginSection.querySelector('input[placeholder="Email"]').value;
        const password = loginSection.querySelector('input[placeholder="Password"]').value;

        if (!email || !password) {
            alert("Please enter email and password.");
            return;
        }

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                // Store JWT token in local storage for session management
                localStorage.setItem('token', data.token);
                localStorage.setItem('userName', data.user.fullName);
                
                // Redirect to Profile Page
                window.location.href = 'profile.html';
            } else {
                alert(data.error || "Invalid Credentials");
            }
        } catch (error) {
            console.error("Login Error:", error);
            alert("Connection error. Make sure your backend server is active.");
        }
    });

    // 5. REDIRECT IF ALREADY LOGGED IN
    // (Optional: If user is already logged in, skip the landing page)
    const token = localStorage.getItem('token');
    if (token) {
        console.log("User already logged in.");
        // You can add a "Go to Dashboard" button in the navbar if you want
    }
});

// 6. SCROLL ANIMATION (Small touch for features)
window.addEventListener('scroll', () => {
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
        const cardTop = card.getBoundingClientRect().top;
        if (cardTop < window.innerHeight - 100) {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }
    });
});