const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// --- 1. MIDDLEWARE ---
app.use(express.json());
app.use(cors());

// --- 2. SERVE FRONTEND FILES ---
// This tells Express that your CSS, JS, and Images are in the /frontend folder
// __dirname is the "backend" folder, ".." goes up to the root, "frontend" goes into the frontend folder
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// --- 3. MONGODB CONNECTION ---
// Make sure you have MONGO_URI in your Render Environment Variables
const MONGO_URI = process.env.MONGO_URI; 
const JWT_SECRET = process.env.JWT_SECRET || "ece2boys_secret_key_99";

if (!MONGO_URI) {
    console.error("❌ ERROR: MONGO_URI is not defined in environment variables!");
}

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Successfully connected to MongoDB Atlas"))
    .catch(err => console.error("❌ MongoDB connection error:", err));

// --- 4. USER DATABASE MODEL ---
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    profilePic: { type: String, default: "https://cdn-icons-png.flaticon.com/512/149/149071.png" }
});

const User = mongoose.model('User', userSchema);

// --- 5. AUTHENTICATION MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: "No token provided" });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: "Token invalid or expired" });
        req.user = user;
        next();
    });
};

// --- 6. API ROUTES ---

// SIGNUP ROUTE
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "Email already registered" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        
        await newUser.save();
        res.status(201).json({ message: "Account created successfully" });
    } catch (error) {
        res.status(500).json({ error: "Signup failed: " + error.message });
    }
});

// LOGIN ROUTE
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        // Create JWT Token
        const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, message: "Login successful" });
    } catch (error) {
        res.status(500).json({ error: "Login failed: " + error.message });
    }
});

// GET PROFILE ROUTE
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: "Could not fetch profile" });
    }
});

// --- 7. CATCH-ALL ROUTE ---
// If the user types any URL that isn't an API, send them the index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// --- 8. START SERVER ---
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`📁 Serving frontend from: ${path.join(__dirname, '..', 'frontend')}`);
});