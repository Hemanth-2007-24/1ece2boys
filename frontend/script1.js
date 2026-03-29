/// --- CONFIGURATION ---
const BACKEND_URL = "https://oneece2boys.onrender.com";

// --- MODAL CONTROL ---
function showModal(type) {
    const overlay = document.getElementById('modal-overlay');
    overlay.style.display = 'flex';
    document.getElementById('modal-login').style.display = (type === 'login') ? 'block' : 'none';
    document.getElementById('modal-signup').style.display = (type === 'signup') ? 'block' : 'none';
}

function closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
}

window.onclick = (e) => {
    if (e.target == document.getElementById('modal-overlay')) closeModal();
};

// --- MAIN LOGIC ---
document.addEventListener('DOMContentLoaded', async () => {
    const navLinks = document.getElementById('nav-links');
    const heroBtn = document.getElementById('hero-btn'); // The "Get Started" button
    const token = localStorage.getItem('token');

    // 1. UPDATE UI IF LOGGED IN
    if (token) {
        try {
            const res = await fetch(`${BACKEND_URL}/api/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                const user = await res.json();

                // Check if profile pic is a relative upload path or full URL
                const profileImgSrc = (user.profilePic && user.profilePic.startsWith('/uploads')) 
                    ? BACKEND_URL + user.profilePic 
                    : user.profilePic;

                // UPDATE NAVBAR: Profile Pic links to profile.html
                navLinks.innerHTML = `
                    <a href="#features">Features</a>
                    <div style="display:flex; align-items:center; gap:15px; margin-left:15px;">
                        <a href="profile.html" style="display:flex; align-items:center;">
                            <img src="${profileImgSrc}" alt="Profile" 
                                 style="width:40px; height:40px; border-radius:50%; border:2px solid #14b8a6; object-fit:cover; cursor:pointer;">
                        </a>
                        <button onclick="logout()" class="btn-outline" style="color:#ff4444; border-color:#ff4444; padding:5px 10px;">Logout</button>
                    </div>`;

                // UPDATE HERO BUTTON: If logged in, click goes to index.html (or dashboard)
                if (heroBtn) {
                    heroBtn.innerText = "Go to Dashboard";
                    heroBtn.onclick = () => {
                        window.location.href = 'index.html'; 
                    };
                }
            } else {
                // If token is invalid, clear it
                localStorage.removeItem('token');
                setupLoggedOutHero(heroBtn);
            }
        } catch (e) {
            console.log("Backend asleep or error fetching profile.");
            setupLoggedOutHero(heroBtn);
        }
    } else {
        setupLoggedOutHero(heroBtn);
    }

    // 2. LOGIN SUBMIT
    const loginSubmit = document.getElementById('login-btn');
    if (loginSubmit) {
        loginSubmit.onclick = async () => {
            const email = document.getElementById('l-email').value;
            const password = document.getElementById('l-pass').value;

            try {
                const res = await fetch(`${BACKEND_URL}/api/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await res.json();
                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    window.location.reload(); // Refresh to apply UI changes
                } else {
                    alert(data.message || "Login failed");
                }
            } catch (err) {
                alert("Server error. Please wait 60 seconds and try again.");
            }
        };
    }

    // 3. SIGNUP SUBMIT
    const signupSubmit = document.getElementById('signup-btn');
    if (signupSubmit) {
        signupSubmit.onclick = async () => {
            const fullName = document.getElementById('s-name').value;
            const email = document.getElementById('s-email').value;
            const password = document.getElementById('s-pass').value;

            try {
                const res = await fetch(`${BACKEND_URL}/api/signup`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fullName, email, password })
                });

                const data = await res.json();
                if (res.ok) {
                    alert("Signup success! Please login.");
                    showModal('login');
                } else {
                    alert(data.message || "Signup failed");
                }
            } catch (err) {
                alert("Connection error.");
            }
        };
    }

});

// Helper for Logged Out state
function setupLoggedOutHero(btn) {
    if (btn) {
        btn.innerText = "Get Started Free";
        btn.onclick = () => showModal('signup');
    }
}

function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html'; // Redirect to home on logout
}