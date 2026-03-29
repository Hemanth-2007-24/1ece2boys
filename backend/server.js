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
app.use(express.json({ limit: '50mb' })); // Increased limit for audio/image base64 processing
app.use(cors());

// Serve uploaded files statically so the frontend can display them
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// --- DATABASE CONFIGURATION (MongoDB) ---
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- USER MODEL ---
const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: '' },
    location: { type: String, default: '' },
    profilePic: { type: String, default: 'https://ui-avatars.com/api/?name=User&background=14b8a6&color=fff' }
});
const User = mongoose.model('User', userSchema);

// --- MULTER SETUP (For Profile Picture Uploads) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname)); // Make filenames unique
    }
});
const upload = multer({ storage });

// --- AUTH MIDDLEWARE ---
// Verifies the user's token before letting them access protected routes
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ message: "Access Denied" });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: "Invalid Token" });
        req.user = user;
        next();
    });
};

// ==========================================
//                 API ROUTES
// ==========================================

// 1. SIGNUP
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;
        
        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "Email already exists" });

        // Hash password and save
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ fullName, email, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: "User registered successfully" });
    } catch (err) {
        res.status(500).json({ message: "Server error during signup" });
    }
});

// 2. LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "Invalid email or password" });

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

        // Generate JWT Token
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        
        res.json({ token, message: "Login successful" });
    } catch (err) {
        res.status(500).json({ message: "Server error during login" });
    }
});

// 3. GET PROFILE
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: "Server error fetching profile" });
    }
});

// 4. UPDATE PROFILE (Text Data)
app.put('/api/profile', authenticateToken, async (req, res) => {
    try {
        const { fullName, phone, location } = req.body;
        
        await User.findByIdAndUpdate(req.user.userId, {
            fullName, phone, location
        });

        res.json({ message: "Profile updated successfully" });
    } catch (err) {
        res.status(500).json({ message: "Server error updating profile" });
    }
});

// 5. UPLOAD PROFILE PICTURE
app.post('/api/upload', authenticateToken, upload.single('profilePic'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "No file uploaded" });

        const filePath = `/uploads/${req.file.filename}`;
        
        // Update user's profilePic URL in DB
        await User.findByIdAndUpdate(req.user.userId, { profilePic: filePath });

        res.json({ message: "Upload successful", filePath });
    } catch (err) {
        res.status(500).json({ message: "Server error during upload" });
    }
});

// 6. OPENROUTER AI VOICE CHAT PROXY
app.post('/api/voice-chat', async (req, res) => {
    const { audioData } = req.body;

    if (!audioData) {
        return res.status(400).json({ success: false, message: "No audio data provided." });
    }

    try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-audio-preview", // The AI model handling audio
                "messages": [
                    {
                        "role": "user",
                        "content":[
                            {
                                "type": "text",
                                "text": "Transcribe this audio precisely. Output only the exact text spoken. Do not include any extra commentary."
                            },
                            {
                                "type": "input_audio",
                                "input_audio": {
                                    "data": audioData,
                                    "format": "wav" // Expected format matching the frontend encoder
                                }
                            }
                        ]
                    }
                ]
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error("OpenRouter API Error:", errText);
            return res.status(response.status).json({ success: false, message: "OpenRouter Error", error: errText });
        }

        const data = await response.json();
        
        if (data.choices && data.choices[0] && data.choices[0].message) {
            const transcribedText = data.choices[0].message.content.trim();
            res.json({ success: true, text: transcribedText });
        } else {
            res.status(500).json({ success: false, message: "Invalid response structure from OpenRouter." });
        }

    } catch (error) {
        console.error("OpenRouter Backend Error:", error);
        res.status(500).json({ success: false, message: "Internal server error connecting to AI." });
    }
});

// --- SERVER LISTENER ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});