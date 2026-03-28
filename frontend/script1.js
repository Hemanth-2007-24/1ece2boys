document.addEventListener('DOMContentLoaded', () => {
    const modalOverlay = document.getElementById('modal-overlay');
    const loginSection = document.getElementById('modal-login');
    const signupSection = document.getElementById('modal-signup');

    window.showModal = (type) => {
        modalOverlay.style.display = 'flex';
        type === 'login' ? (loginSection.style.display='block', signupSection.style.display='none') 
                         : (loginSection.style.display='none', signupSection.style.display='block');
    };

    window.closeModal = () => modalOverlay.style.display = 'none';

    // --- SIGNUP LOGIC ---
    const signupBtn = signupSection.querySelector('.btn-primary');
    signupBtn.onclick = async () => {
        const fullName = signupSection.querySelector('input[placeholder="Full Name"]').value;
        const email = signupSection.querySelector('input[placeholder="Email"]').value;
        const password = signupSection.querySelector('input[placeholder="Password"]').value;

        try {
            const res = await fetch('/api/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, password })
            });
            if (res.ok) { alert("Signup Success!"); showModal('login'); } 
            else { alert("Signup Failed"); }
        } catch (err) { alert("Connection Error"); }
    };

    // --- LOGIN LOGIC ---
    const loginBtn = loginSection.querySelector('.btn-primary');
    loginBtn.onclick = async () => {
        const email = loginSection.querySelector('input[placeholder="Email"]').value;
        const password = loginSection.querySelector('input[placeholder="Password"]').value;

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (res.ok) {
                localStorage.setItem('token', data.token);
                window.location.href = 'profile.html';
            } else { alert(data.error); }
        } catch (err) { alert("Login Error"); }
    };
});