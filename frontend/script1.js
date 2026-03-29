// --- CONFIGURATION ---
// IMPORTANT: Point this to your Web Service URL (the one that runs the server.js)
const BACKEND_URL = "https://oneece2boys.onrender.com"; 

// --- 1. MODAL FUNCTIONS ---
function showModal(type) {
    const overlay = document.getElementById('modal-overlay');
    overlay.style.display = 'flex';
    document.getElementById('modal-login').style.display = (type === 'login') ? 'block' : 'none';
    document.getElementById('modal-signup').style.display = (type === 'signup') ? 'block' : 'none';
}

function closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
}

// Close modal when clicking outside the box
window.onclick = (e) => { 
    if (e.target == document.getElementById('modal-overlay')) closeModal(); 
};

// --- 2. MAIN LOGIC ---
document.addEventListener('DOMContentLoaded', async () => {
    const navLinks = document.getElementById('nav-links');
    const token = localStorage.getItem('token');

    // A. UPDATE UI IF LOGGED IN
    if (token) {
        try {
            const res = await fetch(`${BACKEND_URL}/api/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const user = await res.json();
                navLinks.innerHTML = `
                    <a href="#features">Features</a>
                    <div style="display:flex; align-items:center; gap:10px; margin-left:15px;">
                        <img src="${user.profilePic}" style="width:40px; height:40px; border-radius:50%; border:2px solid #14b8a6; cursor:pointer;">
                        <button onclick="logout()" class="btn-outline" style="color:#ff4444; border-color:#ff4444;">Logout</button>
                    </div>`;
            } else {
                localStorage.removeItem('token');
            }
        } catch (e) {
            console.log("Could not fetch profile. Backend might be asleep.");
        }
    }

    // B. LOGIN SUBMIT
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.onclick = async () => {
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
                    window.location.reload();
                } else {
                    alert(data.message || "Login failed");
                }
            } catch (err) {
                alert("Server error. Please wait 60 seconds for backend to wake up and try again.");
            }
        };
    }

    // C. SIGNUP SUBMIT
    const signupBtn = document.getElementById('signup-btn');
    if (signupBtn) {
        signupBtn.onclick = async () => {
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
                alert("Connection error. Check your internet or backend status.");
            }
        };
    }
});

function logout() {
    localStorage.removeItem('token');
    window.location.reload();
}