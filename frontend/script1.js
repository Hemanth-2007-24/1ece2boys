document.addEventListener('DOMContentLoaded', () => {
    
    // 1. GENERATE HEX GRID BACKGROUND
    const hexGrid = document.querySelector('.hex-grid');
    if (hexGrid) {
        for (let i = 0; i < 50; i++) {
            const hex = document.createElement('div');
            hex.className = 'hex';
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

    // Close modal if clicking outside the window
    window.onclick = function(event) {
        if (event.target === modalOverlay) {
            closeModal();
        }
    };

    // 3. BACKEND API: SIGNUP LOGIC
    const signupBtn = signupSection.querySelector('.btn-primary');
    signupBtn.addEventListener('click', async () => {
        const fullName = signupSection.querySelector('input[placeholder="Full Name"]').value.trim();
        const email = signupSection.querySelector('input[placeholder="Email"]').value.trim();
        const password = signupSection.querySelector('input[placeholder="Password"]').value.trim();

        if (!fullName || !email || !password) {
            alert("Please fill in all fields.");
            return;
        }

        // Change button text to show loading
        signupBtn.innerText = "Creating...";
        signupBtn.disabled = true;

        try {
            const response = await fetch('/api/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                alert("Account created successfully! Please login.");
                showModal('login'); // Switch to login screen
            } else {
                alert("Signup failed: " + (data.error || "Unknown error"));
            }
        } catch (error) {
            console.error("Signup Fetch Error:", error);
            alert("Connection error! Check if the backend server is running.");
        } finally {
            signupBtn.innerText = "Create Account";
            signupBtn.disabled = false;
        }
    });

    // 4. BACKEND API: LOGIN LOGIC
    const loginBtn = loginSection.querySelector('.btn-primary');
    loginBtn.addEventListener('click', async () => {
        const email = loginSection.querySelector('input[placeholder="Email"]').value.trim();
        const password = loginSection.querySelector('input[placeholder="Password"]').value.trim();

        if (!email || !password) {
            alert("Please enter both email and password.");
            return;
        }

        // Change button text to show loading
        loginBtn.innerText = "Logging in...";
        loginBtn.disabled = true;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                // Success: Save token and redirect
                localStorage.setItem('token', data.token);
                window.location.href = '/profile.html';
            } else {
                alert("Login failed: " + (data.error || "Invalid Credentials"));
            }
        } catch (error) {
            console.error("Login Fetch Error:", error);
            alert("Connection error! Check if the backend server is running.");
        } finally {
            loginBtn.innerText = "Login";
            loginBtn.disabled = false;
        }
    });

    // 5. REDIRECT IF ALREADY LOGGED IN
    const token = localStorage.getItem('token');
    if (token) {
        // Change the Login/Signup buttons in the navbar if logged in
        const navLinks = document.querySelector('.nav-links');
        if(navLinks) {
            navLinks.innerHTML = `
                <a href="#features">AI</a>
                <a href="#arduino">Arduino</a>
                <button class="btn-primary" onclick="window.location.href='/profile.html'">Dashboard</button>
                <button class="btn-outline" onclick="localStorage.removeItem('token'); location.reload();">Logout</button>
            `;
        }
    }

    // 6. SCROLL ANIMATION FOR FEATURES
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
});