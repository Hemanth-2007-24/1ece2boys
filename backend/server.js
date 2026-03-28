const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key_123';

// --- MIDDLEWARE ---
app.use(express.json()); // Allows server to read JSON data
app.use(cors());         // Prevents connection blocking

// Serve static files from the "public" folder (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '../public')));

// Serve uploaded images from the "uploads" folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- MONGODB CONNECTION ---
// Using your connection string. Make sure 0.0.0.0/0 is set in Atlas!
const MONGO_URI = "mongodb+srv://ahacks1ece2boys:ahacks1ece2boys@cluster0.8ecy7xk.mongodb.net/farmingDB?retryWrites=true&w=majority";

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected Successfully"))
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

// --- MONGODB SCHEMA ---
const UserSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: String,
    location: String,
    bio: String,
    profilePic: { type: String, default: 'https://i.pravatar.cc/150' }
});
const User = mongoose.model('User', UserSchema);

// --- MULTER SETUP (For Profile Pictures) ---
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// --- API ROUTES ---

// 1. SIGNUP ROUTE
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "Email already in use" });
        }

        // Hash password and save
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();
        
        res.status(201).json({ message: "User created successfully" });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ error: "Server error during signup" });
    }
});

// 2. LOGIN ROUTE
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        // Generate Token
        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
        
        res.json({ token, user: { fullName: user.fullName, email: user.email } });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ error: "Server error during login" });
    }
});

// 3. GET PROFILE DATA
app.get('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: "Unauthorized access" });

        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(401).json({ error: "Invalid or expired token" });
    }
});

// 4. UPDATE PROFILE DATA
app.put('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        
        const updates = req.body;
        const user = await User.findByIdAndUpdate(decoded.userId, updates, { new: true }).select('-password');
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: "Failed to update profile" });
    }
});

// 5. UPLOAD PROFILE PICTURE
app.post('/api/upload', upload.single('profilePic'), async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        
        const picPath = `/uploads/${req.file.filename}`;
        await User.findByIdAndUpdate(decoded.userId, { profilePic: picPath });
        
        res.json({ filePath: picPath });
    } catch (err) {
        res.status(500).json({ error: "Failed to upload image" });
    }
});

// --- CATCH-ALL ROUTE ---
// Sends the index.html file if a user goes to a random URL
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// START SERVER
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});