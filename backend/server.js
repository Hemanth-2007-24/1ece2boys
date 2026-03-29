require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();

// --- 1. CONFIGURATION ---
const PORT = process.env.PORT || 10000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET || "ece2boys_secret_123";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

// --- 2. MIDDLEWARE & CORS ---
app.use(cors({
    origin: ['https://ece2boys-1.onrender.com', 'http://127.0.0.1:5500'], 
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));
app.use(express.json({ limit: '50mb' })); 

// --- 3. DATABASE CONNECTION ---
mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Database: Connected to MongoDB Atlas"))
    .catch(err => console.error("❌ Database: Connection error:", err));

// --- 4. USER MODEL ---
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    profilePic: { type: String, default: "https://cdn-icons-png.flaticon.com/512/149/149071.png" },
    location: { type: String, default: "Vijayawada" }
});
const User = mongoose.model('User', userSchema);

// --- 5. GLOBAL IOT STATE & LOGGING ---
let arduinoConnected = false; 
let latestFarmData = {
    soil_moisture: 0,
    ldr_value: 0,
    pumpStatus: "OFF",
    timestamp: new Date()
};

// --- 6. AUTH MIDDLEWARE ---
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

// --- 7. AI ANALYSIS ENGINE ---
async function analyzeAgriData(userQuery) {
    try {
        // Fetch Satellite Weather for Vijayawada
        const weatherURL = "https://api.open-meteo.com/v1/forecast?latitude=16.5062&longitude=80.6480&current=temperature_2m,relative_humidity_2m,wind_speed_10m&hourly=soil_temperature_0_to_7cm,soil_moisture_0_to_1cm&timezone=Asia%2FKolkata&forecast_days=1";
        const weatherRes = await fetch(weatherURL);
        const w = await weatherRes.json();
        const hIdx = new Date().getHours();

        // Satellite Fallbacks
        const satMoist = w.hourly?.soil_moisture_0_to_1cm?.[hIdx] ?? "N/A";
        const satSoilTemp = w.hourly?.soil_temperature_0_to_7cm?.[hIdx] ?? "N/A";

        const systemPrompt = `
        IDENTITY: You are "1ECE2Boys AI Agri-Scientist".
        ARDUINO SENSORS: Soil Moisture: ${latestFarmData.soil_moisture}%, Light (LDR): ${latestFarmData.ldr_value}.
        SATELLITE DATA: Air Temp: ${w.current.temperature_2m}°C, Sat. Soil Moisture: ${satMoist}, Sat. Soil Temp: ${satSoilTemp}°C, Wind: ${w.current.wind_speed_10m}km/h.
        
        USER QUERY: "${userQuery}"
        
        TASK: Analyze local Arduino data vs Satellite data. Give a professional scientific recommendation. 
        Limit to 35 words. Tone: Professional and Futuristic. No emojis.`;

        const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": `Bearer ${OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                "model": "openai/gpt-4o-mini",
                "messages": [{ "role": "system", "content": systemPrompt }, { "role": "user", "content": userQuery }]
            })
        });

        const data = await aiRes.json();
        return data.choices?.[0]?.message?.content || "AI is currently calibrating. Please retry.";
    } catch (err) {
        return "1ECE2Boys Core: Uplink Error. Unable to process satellite data.";
    }
}

// --- 8. API ROUTES ---

// --- ARDUINO & IOT LOGIC ---
app.post('/api/arduino-data', (req, res) => {
    const { soil_moisture, ldr_value, pump_status } = req.body;

    // Log Connection Event
    if (!arduinoConnected) {
        console.log("\n----------------------------------------------");
        console.log("📡 [SYSTEM]: ARDUINO CORE CONNECTED SUCCESSFULLY");
        console.log(`⏰ Time: ${new Date().toLocaleTimeString()}`);
        console.log("----------------------------------------------\n");
        arduinoConnected = true;
    }

    // Update Data State
    latestFarmData = {
        soil_moisture: soil_moisture ?? latestFarmData.soil_moisture,
        ldr_value: ldr_value ?? latestFarmData.ldr_value,
        pumpStatus: pump_status ?? latestFarmData.pumpStatus,
        timestamp: new Date()
    };

    // Live Sync Log in Console
    console.log(`🔄 [SYNC]: Soil: ${latestFarmData.soil_moisture}% | LDR: ${latestFarmData.ldr_value} | Pump: ${latestFarmData.pumpStatus}`);

    res.status(200).json({ message: 'Data synced to 1ECE2Boys Cloud' });
});

app.get('/api/arduino/data', (req, res) => res.json(latestFarmData));

// --- USER AUTHENTICATION ---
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
        res.status(500).json({ message: "Server error during signup" });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token });
    } catch (error) {
        res.status(500).json({ message: "Server error during login" });
    }
});

app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: "Error fetching profile" });
    }
});

// --- AI INTERFACE ---
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    const answer = await analyzeAgriData(message);
    res.json({ success: true, answer });
});

app.post('/api/voice-chat', async (req, res) => {
    const { audioData } = req.body;
    try {
        const transRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": `Bearer ${OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                "model": "openai/gpt-4o-audio-preview",
                "messages": [{ "role": "user", "content": [{ "type": "text", "text": "Transcribe." }, { "type": "input_audio", "input_audio": { "data": audioData, "format": "wav" } }]}]
            })
        });
        const tData = await transRes.json();
        const userText = tData.choices[0].message.content;
        const aiAnswer = await analyzeAgriData(userText);
        res.json({ success: true, transcription: userText, answer: aiAnswer });
    } catch (e) { res.status(500).json({ error: "Voice processing failed" }); }
});

// --- 9. CONNECTION WATCHDOG ---
// Detects if the Arduino stops sending data for more than 15 seconds
setInterval(() => {
    const now = new Date();
    const timeSinceLastSync = (now - latestFarmData.timestamp) / 1000;

    if (timeSinceLastSync > 15 && arduinoConnected) {
        console.log("\n⚠️  [WARNING]: ARDUINO CORE CONNECTION LOST (Timeout)");
        console.log("----------------------------------------------\n");
        arduinoConnected = false;
    }
}, 5000);

// --- 10. START SERVER ---
app.get('/', (req, res) => res.send("1ECE2Boys AI Agri-Scientist Server is Online"));

app.listen(PORT, () => {
    console.log(`🚀 1ECE2Boys Backend running on port ${PORT}`);
});