require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

// Middleware
app.use(express.json({ limit: '50mb' })); // Large limit for audio data
app.use(cors());

// Static folder for profile pictures
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
if (!fs.existsSync('./uploads')) fs.mkdirSync('./uploads');

// --- MONGODB CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB Atlas'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- SCHEMAS ---
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    profilePic: { type: String, default: 'https://ui-avatars.com/api/?name=User&background=14b8a6&color=fff' }
});
const User = mongoose.model('User', userSchema);

// --- GLOBAL ARDUINO DATA STORE ---
// This stores the latest data received from your hardware
let latestFarmData = {
    soilMoisture: 0,
    temperature: 0,
    humidity: 0,
    pumpStatus: "OFF",
    timestamp: null
};

// --- AUTH MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: "No token provided" });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: "Session expired" });
        req.user = user;
        next();
    });
};

// --- FILE UPLOAD CONFIG (Multer) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ==========================================
//           1. ARDUINO DATA ENDPOINTS
// ==========================================

// Endpoint for Arduino/ESP32 to post data
app.post('/api/arduino/update', (req, res) => {
    const { soil, temp, hum, pump } = req.body;
    
    latestFarmData = {
        soilMoisture: soil || 0,
        temperature: temp || 0,
        humidity: hum || 0,
        pumpStatus: pump || "OFF",
        timestamp: new Date()
    };

    console.log("📡 Data from Arduino:", latestFarmData);
    res.json({ success: true, message: "Server updated" });
});

// Endpoint for Frontend to get current farm status
app.get('/api/arduino/data', (req, res) => {
    res.json(latestFarmData);
});

// ==========================================
//           2. USER AUTHENTICATION
// ==========================================

app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const existing = await User.findOne({ email });
        if (existing) return res.status(400).json({ message: "Email taken" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ fullName, email, password: hashedPassword });
        await user.save();
        res.status(201).json({ message: "Signup Success" });
    } catch (err) { res.status(500).json({ message: "Signup Error" }); }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: "Invalid Credentials" });
    }
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token });
});

app.get('/api/profile', authenticateToken, async (req, res) => {
    const user = await User.findById(req.user.userId).select('-password');
    res.json(user);
});

app.put('/api/profile', authenticateToken, async (req, res) => {
    const { fullName, phone, location } = req.body;
    await User.findByIdAndUpdate(req.user.userId, { fullName, phone, location });
    res.json({ message: "Profile Updated" });
});

app.post('/api/upload', authenticateToken, upload.single('profilePic'), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "No file" });
    const path = `/uploads/${req.file.filename}`;
    await User.findByIdAndUpdate(req.user.userId, { profilePic: path });
    res.json({ filePath: path });
});

// ==========================================
//           3. AI VOICE CHAT ENGINE
// ==========================================

app.post('/api/voice-chat', async (req, res) => {
    const { audioData } = req.body;
    if (!audioData) return res.status(400).json({ message: "No audio" });

    try {
        // STEP A: Transcribe Voice using gpt-4o-audio-preview
        const transcribeRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-audio-preview",
                "messages": [{
                    "role": "user",
                    "content": [
                        { "type": "text", "text": "Transcribe this audio precisely." },
                        { "type": "input_audio", "input_audio": { "data": audioData, "format": "wav" } }
                    ]
                }]
            })
        });
        const transData = await transcribeRes.json();
        const userQuery = transData.choices[0].message.content;

        // STEP B: Fetch Live Weather
        const weatherRes = await fetch('https://api.open-meteo.com/v1/forecast?latitude=16.5167&longitude=80.6167&current=temperature_2m,wind_speed_10m&timezone=Asia%2FKolkata');
        const weather = await weatherRes.json();

        // STEP C: AI Analysis (Combining Arduino + Weather + User Query)
        const farmPrompt = `
            You are the CyberBunker AI Farm Manager.
            LIVE SENSORS: Soil Moisture: ${latestFarmData.soilMoisture}%, Temp: ${latestFarmData.temperature}C, Pump: ${latestFarmData.pumpStatus}.
            OUTDOOR WEATHER: Temp: ${weather.current.temperature_2m}C, Wind: ${weather.current.wind_speed_10m}km/h.
            
            USER REQUEST: "${userQuery}"
            
            INSTRUCTION: Analyze the data and answer the farmer's request. Give scientific advice on irrigation. 
            Keep response under 40 words. No emojis.
        `;

        const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-mini",
                "messages": [{ "role": "system", "content": farmPrompt }]
            })
        });

        const aiData = await aiResponse.json();
        const aiAnswer = aiData.choices[0].message.content;

        // Send results to frontend
        res.json({
            success: true,
            transcription: userQuery,
            answer: aiAnswer
        });

    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ success: false, message: "AI Analysis Failed" });
    }
});

// --- START SERVER ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 CyberBunker Server Active on Port ${PORT}`));