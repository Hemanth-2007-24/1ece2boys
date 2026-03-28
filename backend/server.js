const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 10000; // Render uses port 10000
const JWT_SECRET = 'your_super_secret_key_123';

// --- MIDDLEWARE ---
app.use(express.json());
app.use(cors());

// FIXED PATHS: Go UP one folder from /backend to find /public
const publicPath = path.join(__dirname, '../public');
const uploadsPath = path.join(__dirname, '../uploads');

app.use(express.static(publicPath));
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
    phone: String,
    location: String,
    profilePic: { type: String, default: 'https://i.pravatar.cc/150' }
});
const User = mongoose.model('User', UserSchema);

// --- API ROUTES ---

// SIGNUP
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

// LOGIN
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET);
    res.json({ token, user: { fullName: user.fullName } });
});

// PROFILE DATA
app.get('/api/profile', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).send("Unauthorized");
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        res.json(user);
    } catch (err) { res.status(401).send("Invalid Token"); }
});

// FIXED CATCH-ALL ROUTE: Ensures index.html is found
app.get('*', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});

app.listen(PORT, () => console.log(`🚀 Server is running on port ${PORT}`));