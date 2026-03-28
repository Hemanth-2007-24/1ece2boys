// server.js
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
const JWT_SECRET = 'your_super_secret_key_123';

// Middleware
app.use(express.json());
app.use(cors());
app.use(express.static('public')); // Serves your HTML files
app.use('/uploads', express.static('uploads')); // Serves uploaded images

// MongoDB Connection
const MONGO_URI = "mongodb+srv://ahacks1ece2boys:ahacks1ece2boys@cluster0.8ecy7xk.mongodb.net/farmingDB?retryWrites=true&w=majority";
mongoose.connect(MONGO_URI)
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log("DB Connection Error:", err));

// User Model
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

// File Upload Config (Multer)
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// --- AUTH ROUTES ---

// Sign Up
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: "User created" });
    } catch (err) {
        res.status(400).json({ error: "Email already exists" });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET);
    res.json({ token, user });
});

// --- PROFILE ROUTES ---

// Get Profile (Protected)
app.get('/api/profile', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).send("Unauthorized");
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        res.json(user);
    } catch (err) {
        res.status(401).send("Invalid Token");
    }
});

// Update Profile
app.put('/api/profile', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const updates = req.body;
    const user = await User.findByIdAndUpdate(decoded.userId, updates, { new: true });
    res.json(user);
});

// Upload Picture
app.post('/api/upload', upload.single('profilePic'), async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const picPath = `/uploads/${req.file.filename}`;
    await User.findByIdAndUpdate(decoded.userId, { profilePic: picPath });
    res.json({ filePath: picPath });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));