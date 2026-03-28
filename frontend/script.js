const BACKEND_URL = "https://oneece2boys.onrender.com"; // UPDATE THIS

document.addEventListener('DOMContentLoaded', async () => {
    const navLinks = document.getElementById('nav-links');
    const heroBtn = document.getElementById('hero-btn');
    const token = localStorage.getItem('token');

    // --- CHECK LOGIN STATE ---
    if (token) {
        try {
            const res = await fetch(`${BACKEND_URL}/api/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const user = await res.json();
                let pic = user.profilePic.startsWith('http') ? user.profilePic : BACKEND_URL + user.profilePic;

                // REPLACE NAVBAR BUTTONS WITH IMAGE
                navLinks.innerHTML = `
                    <a href="#features">Features</a>
                    <img src="${pic}" class="nav-profile-img" onclick="window.location.href='profile.html'">
                    <button class="logout-btn" onclick="logout()">Logout</button>
                `;
                if (heroBtn) {
                    heroBtn.innerText = "Go to Dashboard";
                    heroBtn.onclick = () => window.location.href = 'profile.html';
                }
            }
        } catch (e) { console.error("Auth check failed"); }
    }

    // --- LOGIN LOGIC ---
    document.getElementById('login-btn').onclick = async () => {
        const email = document.getElementById('l-email').value;
        const password = document.getElementById('l-pass').value;
        const res = await fetch(`${BACKEND_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok) {
            localStorage.setItem('token', data.token);
            window.location.href = 'index.html'; // Refresh to show profile pic
        } else { alert(data.error); }
    };

    // --- SIGNUP LOGIC ---
    document.getElementById('signup-btn').onclick = async () => {
        const fullName = document.getElementById('s-name').value;
        const email = document.getElementById('s-email').value;
        const password = document.getElementById('s-pass').value;
        const res = await fetch(`${BACKEND_URL}/api/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, password })
        });
        if (res.ok) { alert("Signup Success! Please Login."); showModal('login'); }
    };
});

window.logout = () => { localStorage.removeItem('token'); window.location.reload(); };
window.showModal = (t) => { 
    document.getElementById('modal-overlay').style.display='flex';
    document.getElementById('modal-login').style.display = t==='login'?'block':'none';
    document.getElementById('modal-signup').style.display = t==='signup'?'block':'none';
};
window.closeModal = () => document.getElementById('modal-overlay').style.display='none';