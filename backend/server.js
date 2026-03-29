const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --- 1. THE CORS FIX ---
// Allows your specific frontend to communicate with this backend
app.use(cors({
    origin: 'https://ece2boys-1.onrender.com', // Replace with your frontend URL
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));

app.use(express.json()); // Parses JSON payloads

// --- 2. MONGODB CONNECTION ---
const MONGO_URI = process.env.MONGO_URI; // Ensure this is set in your environment
const JWT_SECRET = process.env.JWT_SECRET || "ece2boys_secret_123";

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB Atlas"))
    .catch(err => console.error("❌ MongoDB connection error:", err));

// --- 3. USER MODEL ---
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    profilePic: { type: String, default: "https://cdn-icons-png.flaticon.com/512/149/149071.png" }
});
const User = mongoose.model('User', userSchema);

// --- 4. AUTH MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// --- 5. API ROUTES ---

// SIGNUP
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "User already exists" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();
        res.status(201).json({ message: "Signup successful" });
    } catch (error) {
        console.error("Signup error:", error);  // Log the error on the server
        res.status(500).json({ message: "Server error during signup" });
    }
});

// LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Server error during login" });
    }
});

// PROFILE (Gets data for the frontend)
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (error) {
        console.error("Profile fetch error:", error);
        res.status(500).json({ message: "Error fetching profile" });
    }
});

// NEW: Route to receive data from Python script
app.post('/api/arduino-data', (req, res) => {
    const { soil_moisture, ldr_value } = req.body;

    // Data Validation
    if (soil_moisture === undefined || ldr_value === undefined) {
        console.warn("Missing data from Arduino:", req.body);
        return res.status(400).json({ message: "Missing soil_moisture or ldr_value" });
    }

    if (typeof soil_moisture !== 'number' || typeof ldr_value !== 'number') {
        console.warn("Invalid data types from Arduino:", req.body);
        return res.status(400).json({ message: "soil_moisture and ldr_value must be numbers" });
    }

    console.log('Data from Arduino:', { soil_moisture, ldr_value });

    // --- Example: Save data to MongoDB ---
    // const sensorData = new SensorData({
    //     soil_moisture: soil_moisture,
    //     ldr_value: ldr_value,
    //     timestamp: new Date()
    // });
    // sensorData.save()
    //   .then(() => console.log("✅ Sensor data saved to DB"))
    //   .catch(err => console.error("❌ Error saving sensor data:", err));

    res.status(200).json({ message: 'Data received successfully' });
});

// --- 6. START SERVER ---
const PORT = process.env.PORT || 10000;
app.listen(PORT, () => {
    console.log(`🚀 Backend running on port ${PORT}`);
});