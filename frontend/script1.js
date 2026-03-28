// --- 1. MODAL CONTROL FUNCTIONS ---
// These are outside DOMContentLoaded so the HTML "onclick" can find them
function showModal(type) {
    const overlay = document.getElementById('modal-overlay');
    const loginSection = document.getElementById('modal-login');
    const signupSection = document.getElementById('modal-signup');

    overlay.style.display = 'flex';

    if (type === 'login') {
        loginSection.style.display = 'block';
        signupSection.style.display = 'none';
    } else {
        loginSection.style.display = 'none';
        signupSection.style.display = 'block';
    }
}

function closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
}

// Close modal if user clicks outside the box
window.onclick = function(event) {
    const overlay = document.getElementById('modal-overlay');
    if (event.target == overlay) {
        closeModal();
    }
}

// --- 2. MAIN LOGIC ---
document.addEventListener('DOMContentLoaded', async () => {
    const navLinks = document.getElementById('nav-links');
    const heroBtn = document.getElementById('hero-btn');
    const token = localStorage.getItem('token');

    // A. CHECK IF USER IS LOGGED IN (Update Navbar)
    if (token) {
        try {
            const res = await fetch('/api/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                const user = await res.json();
                // Change Login/Signup buttons to Profile Picture and Logout
                navLinks.innerHTML = `
                    <a href="#features">Features</a>
                    <div style="display:flex; align-items:center; gap:15px; margin-left:15px;">
                        <img src="${user.profilePic || 'https://via.placeholder.com/40'}" 
                             style="width:40px; height:40px; border-radius:50%; border:2px solid #14b8a6; cursor:pointer; object-fit:cover;"
                             title="${user.fullName}">
                        <button onclick="logout()" class="btn-outline" style="border-color:#ff4444; color:#ff4444; padding: 5px 10px;">Logout</button>
                    </div>
                `;
                
                // Change Hero Button to go to a dashboard/profile
                if (heroBtn) {
                    heroBtn.innerText = "View Dashboard";
                    heroBtn.onclick = () => alert("Dashboard coming soon!");
                }
            } else {
                localStorage.removeItem('token'); // Token expired or invalid
            }
        } catch (err) {
            console.log("Not logged in or server unreachable.");
        }
    }

    // B. LOGIN LOGIC
    const loginSubmit = document.getElementById('login-btn');
    if (loginSubmit) {
        loginSubmit.onclick = async () => {
            const email = document.getElementById('l-email').value;
            const password = document.getElementById('l-pass').value;

            if (!email || !password) {
                alert("Please enter both email and password.");
                return;
            }

            try {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await res.json();

                if (res.ok) {
                    localStorage.setItem('token', data.token);
                    window.location.reload(); // Refresh to show logged-in state
                } else {
                    alert(data.message || "Login failed. Check your credentials.");
                }
            } catch (err) {
                console.error("Login error:", err);
                alert("Server error. Make sure your backend is running!");
            }
        };
    }

    // C. SIGNUP LOGIC
    const signupSubmit = document.getElementById('signup-btn');
    if (signupSubmit) {
        signupSubmit.onclick = async () => {
            const fullName = document.getElementById('s-name').value;
            const email = document.getElementById('s-email').value;
            const password = document.getElementById('s-pass').value;

            if (!fullName || !email || !password) {
                alert("Please fill in all fields.");
                return;
            }

            try {
                const res = await fetch('/api/signup', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fullName, email, password })
                });

                const data = await res.json();

                if (res.ok) {
                    alert("Signup Success! You can now log in.");
                    showModal('login');
                } else {
                    alert(data.message || "Signup failed. Email might already be in use.");
                }
            } catch (err) {
                console.error("Signup error:", err);
                alert("Server error. Could not connect to backend.");
            }
        };
    }
});

// --- 3. LOGOUT FUNCTION ---
function logout() {
    localStorage.removeItem('token');
    window.location.reload();
}