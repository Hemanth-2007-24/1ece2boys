require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();

// --- FIXED CONNECTION SETTINGS ---
app.use(cors()); // Crucial: Allows frontend to connect
app.use(express.json({ limit: '50mb' }));

// Health Check Route
app.get('/', (req, res) => res.send("1ECE2Boys AI Server is Online"));

// --- DATABASE ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB Error:', err));

const userSchema = new mongoose.Schema({
    fullName: String,
    email: { type: String, unique: true },
    password: { type: String },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    profilePic: { type: String, default: 'https://ui-avatars.com/api/?name=User&background=14b8a6&color=fff' }
});
const User = mongoose.model('User', userSchema);

// --- ARDUINO LIVE DATA ---
let latestFarmData = {
    soilMoisture: 45,
    temperature: 28,
    humidity: 60,
    pumpStatus: "OFF",
    timestamp: new Date()
};

// ==========================================
//           AI ANALYSIS LOGIC (FIXED)
// ==========================================

async function getAgriAIResponse(userQuery) {
    try {
        // Fetch Agricultural Weather (Vijayawada)
        const weatherURL = "https://api.open-meteo.com/v1/forecast?latitude=16.5062&longitude=80.6480&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m&hourly=soil_temperature_0_to_7cm,soil_moisture_0_to_1cm&timezone=Asia%2FKolkata&forecast_days=1";
        
        const weatherRes = await fetch(weatherURL);
        const w = await weatherRes.json();
        const hIdx = new Date().getHours();

        // Safe extraction of potentially null values
        const satMoist = w.hourly?.soil_moisture_0_to_1cm?.[hIdx] ?? "N/A";
        const satSoilTemp = w.hourly?.soil_temperature_0_to_7cm?.[hIdx] ?? "N/A";
        const airTemp = w.current?.temperature_2m ?? "N/A";

        const systemPrompt = `
        IDENTITY: You are "1ECE2Boys AI".
        LOCAL DATA: Soil ${latestFarmData.soilMoisture}%, Temp ${latestFarmData.temperature}°C, Pump ${latestFarmData.pumpStatus}.
        SATELLITE DATA: Air Temp ${airTemp}°C, Soil Temp ${satSoilTemp}°C, Sat. Moisture ${satMoist}.
        TASK: Analyze data and answer the user query: "${userQuery}". Give 1 scientific tip. Max 35 words. Professional tone. No emojis.
        `;

        const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-mini",
                "messages": [{ "role": "system", "content": systemPrompt }, { "role": "user", "content": userQuery }]
            })
        });

        const data = await aiRes.json();
        return data.choices?.[0]?.message?.content || "AI is calibrating. Please re-send query.";

    } catch (err) {
        console.error("AI Error:", err);
        return "System Link unstable. Checking satellite telemetry...";
    }
}

// ==========================================
//                 API ROUTES
// ==========================================

app.post('/api/arduino/update', (req, res) => {
    const { soil, temp, hum, pump } = req.body;
    latestFarmData = { soilMoisture: soil, temperature: temp, humidity: hum, pumpStatus: pump, timestamp: new Date() };
    res.json({ success: true });
});

app.get('/api/arduino/data', (req, res) => res.json(latestFarmData));

app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    const answer = await getAgriAIResponse(message);
    res.json({ success: true, answer });
});

// Authentication Routes
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        const hashed = await bcrypt.hash(password, 10);
        const user = new User({ fullName, email, password: hashed });
        await user.save();
        res.status(201).json({ success: true });
    } catch (e) { res.status(400).json({ message: "Error" }); }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (user && await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
        res.json({ token });
    } else res.status(401).json({ message: "Invalid credentials" });
});

// --- RENDER PORT FIX ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 1ECE2Boys Core Active on Port ${PORT}`));