const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors'); // Keep for flexibility, though not strictly needed in unified

const app = express();

// 1. CONFIGURATION
const PORT = process.env.PORT || 10000;
const JWT_SECRET = 'ece2boys_unified_master_key_2024';
const MONGO_URI = "mongodb+srv://ahacks1ece2boys:ahacks1ece2boys@cluster0.8ecy7xk.mongodb.net/farmingDB?retryWrites=true&w=majority";

// 2. MIDDLEWARE
app.use(express.json());
app.use(cors()); // Allows cross-origin if you ever test from different domains

// 3. STORAGE & STATIC FILES
// Serve the 'public' folder where index.html, script1.js, etc. live
const publicPath = path.join(__dirname, '../public');
app.use(express.static(publicPath));

// Setup Uploads folder for profile pictures
const uploadsPath = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}
app.use('/uploads', express.static(uploadsPath));

// 4. MONGODB CONNECTION
mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected Successfully"))
    .catch(err => console.error("❌ MongoDB Connection Error:", err));

// 5. USER SCHEMA & MODEL
const UserSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    location: { type: String, default: "" },
    profilePic: { type: String, default: 'https://ui-avatars.com/api/?name=User&background=14b8a6&color=fff' }
});
const User = mongoose.model('User', UserSchema);

// 6. MULTER CONFIG (FOR IMAGE UPLOADS)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsPath);
    },
    filename: (req, file, cb) => {
        cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// 7. API ROUTES

// --- SIGNUP ---
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const exists = await User.findOne({ email });
        if (exists) return res.status(400).json({ error: "Email already registered" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: "User created" });
    } catch (err) {
        res.status(500).json({ error: "Signup error" });
    }
});

// --- LOGIN ---
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ error: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: "Invalid credentials" });

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { fullName: user.fullName } });
    } catch (err) {
        res.status(500).json({ error: "Login error" });
    }
});

// --- GET PROFILE ---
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

// --- UPDATE PROFILE (Text Data) ---
app.put('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        
        const { fullName, phone, location } = req.body;
        const updatedUser = await User.findByIdAndUpdate(
            decoded.userId, 
            { fullName, phone, location }, 
            { new: true }
        ).select('-password');
        
        res.json(updatedUser);
    } catch (err) {
        res.status(500).json({ error: "Update failed" });
    }
});

// --- UPLOAD PROFILE PICTURE ---
app.post('/api/upload', upload.single('profilePic'), async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ error: "Unauthorized" });

        const decoded = jwt.verify(token, JWT_SECRET);
        // We store the relative path for the frontend to use
        const picPath = `/uploads/${req.file.filename}`;
        
        await User.findByIdAndUpdate(decoded.userId, { profilePic: picPath });
        res.json({ filePath: picPath });
    } catch (err) {
        res.status(500).json({ error: "Image upload failed" });
    }
});

// 8. CATCH-ALL ROUTE (MUST BE LAST)
// This serves index.html for any route not defined above (helps with refreshing)
app.get('*', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});

// 9. START SERVER
app.listen(PORT, () => {
    console.log(`🚀 Unified Server is running on port ${PORT}`);
});