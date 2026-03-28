const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Path to your frontend folder (goes up one level from 'backend', then into 'frontend')
const frontendPath = path.join(__dirname, '../frontend');

// Serve static files (CSS, JS, images) from the 'frontend' folder
app.use(express.static(frontendPath));

// Route: Main Dashboard (index.html)
app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Route: AI Monitor (home.html)
app.get('/home', (req, res) => {
    res.sendFile(path.join(frontendPath, 'home.html'));
});

// Route: User Profile (profile.html)
app.get('/profile', (req, res) => {
    res.sendFile(path.join(frontendPath, 'profile.html'));
});

// 404 Fallback
app.use((req, res) => {
    res.status(404).send('<h1>404: Page not found</h1><a href="/">Go back home</a>');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});