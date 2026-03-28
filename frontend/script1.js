document.addEventListener('DOMContentLoaded', async () => {
    const navLinks = document.getElementById('nav-links');
    const heroBtn = document.getElementById('hero-action-btn');
    const token = localStorage.getItem('token');

    // 1. UPDATE NAVBAR IF LOGGED IN
    if (token) {
        try {
            const res = await fetch('/api/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const user = await res.json();
                navLinks.innerHTML = `
                    <a href="#features">Features</a>
                    <div style="display:flex; align-items:center; gap:10px; margin-left:15px;">
                        <img src="${user.profilePic}" onclick="window.location.href='profile.html'" 
                             style="width:40px; height:40px; border-radius:50%; border:2px solid #14b8a6; cursor:pointer; object-fit:cover;">
                        <button onclick="logout()" style="background:none; border:none; color:#ff4444; cursor:pointer; font-weight:bold;">Logout</button>
                    </div>
                `;
                if (heroBtn) {
                    heroBtn.innerText = "Go to Dashboard";
                    heroBtn.onclick = () => window.location.href = 'profile.html';
                }
            }
        } catch (e) { console.log("Profile load failed"); }
    }

    // 2. LOGIN LOGIC
    const loginSubmit = document.getElementById('login-submit-btn');
    if(loginSubmit) loginSubmit.onclick = async () => {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        if (res.ok) {
            const data = await res.json();
            localStorage.setItem('token', data.token);
            window.location.href = '/';
        } else { alert("Login failed"); }
    };

    // 3. SIGNUP LOGIC
    const signupSubmit = document.getElementById('signup-submit-btn');
    if(signupSubmit) signupSubmit.onclick = async () => {
        const fullName = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const res = await fetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, password })
        });
        if (res.ok) { alert("Signup Success! Now Login."); showModal('login'); }
    };
});

function logout() { localStorage.removeItem('token'); window.location.reload(); }
// (Keep your showModal and closeModal functions here)