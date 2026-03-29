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

// --- MIDDLEWARE ---
app.use(cors()); // Fixes "Connection Error" from Frontend
app.use(express.json({ limit: '50mb' })); // Large limit for audio/image data

// Serve static files for profile pictures
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- DATABASE CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ 1ECE2Boys DB Connected'))
    .catch(err => console.error('❌ DB Error:', err));

// --- USER SCHEMA ---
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
let latestFarmData = {
    soilMoisture: 45,
    temperature: 28,
    humidity: 60,
    pumpStatus: "OFF",
    timestamp: new Date()
};

// --- AUTH MIDDLEWARE ---
const authenticate = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ message: "No token provided" });
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ message: "Invalid session" });
        req.user = decoded;
        next();
    });
};

// --- MULTER SETUP ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ==========================================
//           1. ARDUINO HARDWARE API
// ==========================================

// Arduino/ESP32 POSTs data here
app.post('/api/arduino/update', (req, res) => {
    const { soil, temp, hum, pump } = req.body;
    latestFarmData = { 
        soilMoisture: soil || 0, 
        temperature: temp || 0, 
        humidity: hum || 0, 
        pumpStatus: pump || "OFF", 
        timestamp: new Date() 
    };
    res.json({ success: true });
});

// Frontend GETs data from here
app.get('/api/arduino/data', (req, res) => res.json(latestFarmData));

// ==========================================
//           2. SHARED AI ANALYSIS ENGINE
// ==========================================

async function getAgriculturalAIResponse(userQuery) {
    try {
        // Fetch Advanced Agri-Weather for Vijayawada (Soil Moisture/Temp/Wind/Air)
        const weatherURL = "https://api.open-meteo.com/v1/forecast?latitude=16.5062&longitude=80.6480&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m&hourly=soil_temperature_0_to_7cm,soil_moisture_0_to_1cm&timezone=Asia%2FKolkata&forecast_days=1";
        
        const weatherRes = await fetch(weatherURL);
        const w = await weatherRes.json();

        // Get index for current hour
        const hIdx = new Date().getHours();
        const satelliteMoisture = w.hourly.soil_moisture_0_to_1cm[hIdx];
        const satelliteSoilTemp = w.hourly.soil_temperature_0_to_7cm[hIdx];

        const systemPrompt = `
        IDENTITY: You are "1ECE2Boys AI", a high-tech Agricultural Data Scientist.
        
        LOCAL FARM DATA (Arduino):
        - Soil Moisture: ${latestFarmData.soilMoisture}%
        - Air Temp: ${latestFarmData.temperature}°C
        - Humidity: ${latestFarmData.humidity}%
        - Water Pump: ${latestFarmData.pumpStatus}
        
        SATELLITE DATA (Open-Meteo Vijayawada):
        - Ambient Air Temp: ${w.current.temperature_2m}°C
        - Satellite Soil Moisture: ${satelliteMoisture} m³/m³
        - Satellite Soil Temp: ${satelliteSoilTemp}°C
        - Wind Speed: ${w.current.wind_speed_10m} km/h
        - Wind Direction: ${w.current.wind_direction_10m}°
        
        TASK:
        Analyze the discrepancy between local sensors and satellite data. Provide a precise agricultural recommendation. 
        Limit response to 45 words. Tone: Professional, Scientific, Futuristic. No emojis.
        `;

        const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-mini",
                "messages": [
                    { "role": "system", "content": systemPrompt },
                    { "role": "user", "content": userQuery }
                ]
            })
        });

        const data = await aiRes.json();
        return data.choices[0].message.content;

    } catch (err) {
        console.error("AI Engine Error:", err);
        return "1ECE2Boys Core Offline. Unable to analyze satellite data.";
    }
}

// ==========================================
//           3. CHAT & VOICE ENDPOINTS
// ==========================================

// TEXT CHAT
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    const answer = await getAgriculturalAIResponse(message);
    res.json({ success: true, answer });
});

// VOICE CHAT
app.post('/api/voice-chat', async (req, res) => {
    const { audioData } = req.body;
    try {
        // 1. Transcribe Voice using OpenAI Audio model
        const transRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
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
                        { "type": "text", "text": "Transcribe precisely." },
                        { "type": "input_audio", "input_audio": { "data": audioData, "format": "wav" } }
                    ]
                }]
            })
        });
        const transData = await transRes.json();
        const transcription = transData.choices[0].message.content;

        // 2. Analyze using Agri-Engine
        const answer = await getAgriculturalAIResponse(transcription);

        res.json({ success: true, transcription, answer });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// ==========================================
//           4. USER MANAGEMENT APIs
// ==========================================

app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const hashed = await bcrypt.hash(password, 10);
        const user = new User({ fullName, email, password: hashed });
        await user.save();
        res.status(201).json({ message: "Signup Success" });
    } catch (err) { res.status(400).json({ message: "Email already in use" }); }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (user && await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ token });
    } else {
        res.status(401).json({ message: "Invalid credentials" });
    }
});

app.get('/api/profile', authenticate, async (req, res) => {
    const user = await User.findById(req.user.userId).select('-password');
    res.json(user);
});

app.put('/api/profile', authenticate, async (req, res) => {
    await User.findByIdAndUpdate(req.user.userId, req.body);
    res.json({ message: "Updated" });
});

app.post('/api/upload', authenticate, upload.single('profilePic'), async (req, res) => {
    const path = `/uploads/${req.file.filename}`;
    await User.findByIdAndUpdate(req.user.userId, { profilePic: path });
    res.json({ filePath: path });
});

// --- START SERVER ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 1ECE2Boys Server Active on Port ${PORT}`));