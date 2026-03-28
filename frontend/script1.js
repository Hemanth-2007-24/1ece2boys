// --- MODAL CONTROL FUNCTIONS ---
// These need to be outside DOMContentLoaded so the HTML onclick attributes can find them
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

// Close modal if user clicks outside the white box
window.onclick = function(event) {
    const overlay = document.getElementById('modal-overlay');
    if (event.target == overlay) {
        closeModal();
    }
}

// --- MAIN LOGIC ---
document.addEventListener('DOMContentLoaded', async () => {
    const navLinks = document.getElementById('nav-links');
    const heroBtn = document.getElementById('hero-btn'); // Matched to HTML id="hero-btn"
    const token = localStorage.getItem('token');

    // 1. UPDATE NAVBAR IF LOGGED IN
    if (token) {
        try {
            const res = await fetch('/api/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (res.ok) {
                const user = await res.json();
                // Replace Login/Signup buttons with Profile Pic and Logout
                navLinks.innerHTML = `
                    <a href="#features">Features</a>
                    <div style="display:flex; align-items:center; gap:15px; margin-left:15px;">
                        <img src="${user.profilePic || 'https://via.placeholder.com/40'}" 
                             onclick="window.location.href='profile.html'" 
                             style="width:40px; height:40px; border-radius:50%; border:2px solid #14b8a6; cursor:pointer; object-fit:cover;">
                        <button onclick="logout()" class="btn-outline" style="border-color:#ff4444; color:#ff4444; padding: 5px 10px;">Logout</button>
                    </div>
                `;
                
                // Change Hero Button behavior
                if (heroBtn) {
                    heroBtn.innerText = "Go to Dashboard";
                    heroBtn.onclick = () => window.location.href = 'profile.html';
                }
            } else {
                // If token is invalid/expired, clear it
                localStorage.removeItem('token');
            }
        } catch (e) { 
            console.log("Profile load failed. Might be running locally without a server."); 
        }
    }

    // 2. LOGIN LOGIC
    const loginSubmit = document.getElementById('login-btn'); // Matched to HTML id="login-btn"
    if (loginSubmit) {
        loginSubmit.onclick = async () => {
            const email = document.getElementById('l-email').value; // Matched to HTML id="l-email"
            const password = document.getElementById('l-pass').value; // Matched to HTML id="l-pass"

            if (!email || !password) {
                alert("Please fill in all fields");
                return;
            }

            try {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                if (res.ok) {
                    const data = await res.json();
                    localStorage.setItem('token', data.token);
                    window.location.reload(); // Refresh to update UI
                } else { 
                    alert("Login failed: Invalid credentials"); 
                }
            } catch (err) {
                alert("Server error. Make sure your backend is running!");
            }
        };
    }

    // 3. SIGNUP LOGIC
    const signupSubmit = document.getElementById('signup-btn'); // Matched to HTML id="signup-btn"
    if (signupSubmit) {
        signupSubmit.onclick = async () => {
            const fullName = document.getElementById('s-name').value; // Matched to HTML id="s-name"
            const email = document.getElementById('s-email').value;    // Matched to HTML id="s-email"
            const password = document.getElementById('s-pass').value; // Matched to HTML id="s-pass"

            if (!fullName || !email || !password) {
                alert("Please fill in all fields");
                return;
            }

            try {
                const res = await fetch('/api/signup', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fullName, email, password })
                });

                if (res.ok) { 
                    alert("Signup Success! Now Login."); 
                    showModal('login'); 
                } else {
                    alert("Signup failed. User might already exist.");
                }
            } catch (err) {
                alert("Server error. Make sure your backend is running!");
            }
        };
    }
});

function logout() { 
    localStorage.removeItem('token'); 
    window.location.reload(); 
}