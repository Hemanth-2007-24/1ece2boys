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

// Render uses port 10000 by default
const PORT = process.env.PORT || 10000;

// This secret signs your login tokens. 
// Best practice: Set this in Render's "Environment Variables" tab.
const JWT_SECRET = process.env.JWT_SECRET || 'ece2boys_super_secret_key_9988';

// --- 1. CORS CONFIGURATION (CRITICAL) ---
// This allows your separate Static Site to talk to this Web Service API
app.use(cors({
    origin: "*", // Allows any frontend to connect. You can change this to your static site URL later.
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"] // MUST include Authorization for profile access
}));

// Handle Pre-flight OPTIONS requests
app.options('*', cors());

// --- 2. MIDDLEWARE ---
app.use(express.json()); // Parses incoming JSON data

// --- 3. UPLOADS DIRECTORY SETUP ---
// This ensures the "uploads" folder exists on the server to store profile pictures
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}
// Serves the images so the frontend can display them (e.g., https://yoursite.com/uploads/img.jpg)
app.use('/uploads', express.static(uploadsPath));

// --- 4. MONGODB CONNECTION ---
const MONGO_URI = "mongodb+srv://ahacks1ece2boys:ahacks1ece2boys@cluster0.8ecy7xk.mongodb.net/farmingDB?retryWrites=true&w=majority";

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected Successfully"))
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

// --- 5. USER DATABASE SCHEMA ---
const UserSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    location: { type: String, default: "" },
    profilePic: { type: String, default: 'https://i.pravatar.cc/150' }
});
const User = mongoose.model('User', UserSchema);

// --- 6. MULTER SETUP (FOR IMAGE UPLOADS) ---
const storage = multer.diskStorage({
    destination: uploadsPath,
    filename: (req, file, cb) => {
        cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// --- 7. API ROUTES ---

// A. USER SIGNUP
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ error: "Email already registered" });

        // Securely hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();
        
        res.status(201).json({ message: "User created successfully" });
    } catch (err) {
        console.error("Signup Error:", err);
        res.status(500).json({ error: "Server error during signup" });
    }
});

// B. USER LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ error: "User not found" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: "Invalid password" });

        // Create a JWT Token valid for 7 days
        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
        
        res.json({ 
            token, 
            user: { fullName: user.fullName, email: user.email } 
        });
    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ error: "Server error during login" });
    }
});

// C. GET PROFILE (Protected Route)
app.get('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: "No token, authorization denied" });

        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        
        if (!user) return res.status(404).json({ error: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(401).json({ error: "Token is not valid" });
    }
});

// D. UPDATE PROFILE (Protected Route)
app.put('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        
        const { fullName, phone, location } = req.body;
        const user = await User.findByIdAndUpdate(
            decoded.userId, 
            { fullName, phone, location }, 
            { new: true }
        ).select('-password');
        
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: "Failed to update profile" });
    }
});

// E. UPLOAD PROFILE PICTURE (Protected Route)
app.post('/api/upload', upload.single('profilePic'), async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        
        const picPath = `/uploads/${req.file.filename}`;
        await User.findByIdAndUpdate(decoded.userId, { profilePic: picPath });
        
        res.json({ filePath: picPath });
    } catch (err) {
        res.status(500).json({ error: "Upload failed" });
    }
});

// --- 8. START THE SERVER ---
app.listen(PORT, () => {
    console.log(`🚀 API Service running on port ${PORT}`);
    console.log(`📡 CORS enabled for cross-origin requests`);
});