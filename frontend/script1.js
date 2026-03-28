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
        const data = await res.json();
        if (res.ok) {
            alert("Signup Success!");
            showModal('login');
        } else {
            alert("Server says: " + data.error);
        }
    } catch (err) {
        // THIS WILL TELL US THE REAL PROBLEM
        console.error("DEBUG ERROR:", err);
        alert("REAL ERROR: " + err.message); 
    }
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
        } else {
            alert("Login Failed: " + data.error);
        }
    } catch (err) {
        console.error("DEBUG ERROR:", err);
        alert("REAL ERROR: " + err.message);
    }
};