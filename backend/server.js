const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 10000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key_123';

// --- MIDDLEWARE ---
app.use(express.json());
app.use(cors());

// --- SMART STATIC PATH DETECTION ---
// This part finds your index.html automatically
let publicPath = path.join(__dirname, 'public'); // Try inside backend/ first

if (!fs.existsSync(path.join(publicPath, 'index.html'))) {
    publicPath = path.join(__dirname, '../public'); // Try outside backend/ next
}

// Check one more time, maybe it's just in the root folder?
if (!fs.existsSync(path.join(publicPath, 'index.html'))) {
    publicPath = path.join(__dirname, '..'); 
}

console.log("📂 Server is looking for HTML files in:", publicPath);
app.use(express.static(publicPath));

// Ensure the uploads folder exists for profile pictures
const uploadsPath = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// --- MONGODB CONNECTION ---
const MONGO_URI = "mongodb+srv://ahacks1ece2boys:ahacks1ece2boys@cluster0.8ecy7xk.mongodb.net/farmingDB?retryWrites=true&w=majority";

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected Successfully"))
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

// --- USER SCHEMA ---
const UserSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    location: { type: String, default: "" },
    profilePic: { type: String, default: 'https://i.pravatar.cc/150' }
});
const User = mongoose.model('User', UserSchema);

// --- MULTER SETUP ---
const storage = multer.diskStorage({
    destination: uploadsPath,
    filename: (req, file, cb) => {
        cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// --- API ROUTES ---

// 1. SIGNUP
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ error: "Email already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: "User created" });
    } catch (err) {
        res.status(500).json({ error: "Signup failed" });
    }
});

// 2. LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: "Invalid credentials" });
        }
        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { fullName: user.fullName, email: user.email } });
    } catch (err) {
        res.status(500).json({ error: "Login failed" });
    }
});

// 3. GET PROFILE
app.get('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: "Unauthorized" });
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        res.json(user);
    } catch (err) {
        res.status(401).json({ error: "Invalid token" });
    }
});

// --- CATCH-ALL ROUTE ---
// If the user refreshes the page or visits a link directly, serve index.html
app.get('*', (req, res) => {
    const indexPath = path.join(publicPath, 'index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).send("Error: index.html not found. Check if your folder is named 'public' (lowercase).");
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});