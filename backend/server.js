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
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Static folder for uploads
const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- DB CONNECTION ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ 1ECE2Boys MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- USER SCHEMA ---
const userSchema = new mongoose.Schema({
    fullName: String,
    email: { type: String, unique: true },
    password: { type: String },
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

// ==========================================
//           AI ANALYSIS ENGINE (FIXED)
// ==========================================

async function getAgriAIResponse(userQuery) {
    try {
        // 1. Fetch Weather (Vijayawada)
        const weatherURL = "https://api.open-meteo.com/v1/forecast?latitude=16.5062&longitude=80.6480&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m&hourly=soil_temperature_0_to_7cm,soil_moisture_0_to_1cm&timezone=Asia%2FKolkata&forecast_days=1";
        
        const weatherRes = await fetch(weatherURL);
        if (!weatherRes.ok) throw new Error("Weather API Error");
        const w = await weatherRes.json();

        // 2. Safe Extraction (Fix for 'null' values)
        const hIdx = new Date().getHours();
        const satMoisture = (w.hourly && w.hourly.soil_moisture_0_to_1cm && w.hourly.soil_moisture_0_to_1cm[hIdx] !== null) 
                            ? w.hourly.soil_moisture_0_to_1cm[hIdx] : "N/A";
        const satSoilTemp = (w.hourly && w.hourly.soil_temperature_0_to_7cm && w.hourly.soil_temperature_0_to_7cm[hIdx] !== null) 
                            ? w.hourly.soil_temperature_0_to_7cm[hIdx] : "N/A";
        const airTemp = (w.current && w.current.temperature_2m !== null) ? w.current.temperature_2m : "N/A";

        // 3. AI System Prompt
        const systemPrompt = `
        IDENTITY: You are "1ECE2Boys AI", a high-tech Agricultural Data Scientist.
        
        DATA CONTEXT:
        - Local Arduino: Soil ${latestFarmData.soilMoisture}%, Temp ${latestFarmData.temperature}°C, Pump ${latestFarmData.pumpStatus}.
        - Satellite: Air Temp ${airTemp}°C, Soil Temp ${satSoilTemp}°C, Soil Moisture ${satMoisture} m³/m³.
        
        TASK:
        Analyze the discrepancy and give 1 scientific advice. Limit to 35 words. Professional tone. No emojis.
        `;

        // 4. OpenRouter Call
        const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://ece2boys-1.onrender.com",
                "X-Title": "1ECE2Boys AI"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-mini",
                "messages": [{ "role": "system", "content": systemPrompt }, { "role": "user", "content": userQuery }]
            })
        });

        const data = await aiRes.json();
        if (data.error) return `AI Error: ${data.error.message || "Key Issue"}`;
        
        return data.choices[0].message.content;

    } catch (err) {
        console.error("AI Logic Failure:", err);
        return "1ECE2Boys Analysis Core is recovering. Please re-send request.";
    }
}

// ==========================================
//                 API ROUTES
// ==========================================

// Arduino Update
app.post('/api/arduino/update', (req, res) => {
    const { soil, temp, hum, pump } = req.body;
    latestFarmData = { soilMoisture: soil, temperature: temp, humidity: hum, pumpStatus: pump, timestamp: new Date() };
    res.json({ success: true });
});

app.get('/api/arduino/data', (req, res) => res.json(latestFarmData));

// Chat Endpoints
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    const answer = await getAgriAIResponse(message);
    res.json({ success: true, answer });
});

app.post('/api/voice-chat', async (req, res) => {
    const { audioData } = req.body;
    try {
        const transRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                "model": "openai/gpt-4o-audio-preview",
                "messages": [{ "role": "user", "content": [{ "type": "text", "text": "Transcribe." }, { "type": "input_audio", "input_audio": { "data": audioData, "format": "wav" } }]}]
            })
        });
        const tData = await transRes.json();
        const userText = tData.choices[0].message.content;
        const aiAnswer = await getAgriAIResponse(userText);
        res.json({ success: true, transcription: userText, answer: aiAnswer });
    } catch (e) { res.status(500).json({ error: "Voice processing failed" }); }
});

// Standard Auth (Login/Signup/Profile)
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const hashed = await bcrypt.hash(password, 10);
        const user = new User({ fullName, email, password: hashed });
        await user.save();
        res.status(201).json({ success: true });
    } catch (e) { res.status(400).json({ message: "User exists" }); }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (user && await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
        res.json({ token });
    } else res.status(401).json({ message: "Fail" });
});

app.get('/api/profile', async (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: "No token" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    res.json(user);
});

// Start Server
app.listen(5000, () => console.log('🚀 Server running on Port 5000'));