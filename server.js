const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Configuration
const JWT_SECRET = 'signsense-secret-key-2023';
const USERS_FILE = path.join(__dirname, 'users.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Ensure directories and files exist
const initializeApp = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([]));
  }
};

// User data functions
const readUsers = () => {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeUsers = (users) => {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing users file:', error);
    return false;
  }
};

// Mock sign language detection data
const SIGN_LANGUAGE_GESTURES = {
  'A': 'A - Make a fist with your thumb on the side',
  'B': 'B - Flat hand with fingers together',
  'C': 'C - Curved hand shape like the letter C',
  'HELLO': 'HELLO - Salute gesture',
  'THANK YOU': 'THANK YOU - Hand moving from chin forward',
  'PLEASE': 'PLEASE - Circular motion on chest',
  'YES': 'YES - Nodding fist',
  'NO': 'NO - Shaking finger',
  'HELP': 'HELP - Thumb up on flat hand',
  'I LOVE YOU': 'I LOVE YOU - Combination of I, L, and Y signs'
};

// Simulate ML model prediction
const simulateDetection = () => {
  const gestures = Object.keys(SIGN_LANGUAGE_GESTURES);
  const randomGesture = gestures[Math.floor(Math.random() * gestures.length)];
  const confidence = (Math.random() * 30 + 70).toFixed(1);
  
  return {
    label: randomGesture,
    confidence: parseFloat(confidence),
    description: SIGN_LANGUAGE_GESTURES[randomGesture]
  };
};

// ==================== ROUTES ====================

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'SignSense Backend is running!',
    timestamp: new Date().toISOString()
  });
});

// Register user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const users = readUsers();
    const existingUser = users.find(user => 
      user.email === email || user.username === username
    );

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email or username' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      username,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    const success = writeUsers(users);

    if (!success) {
      return res.status(500).json({ error: 'Failed to create user' });
    }

    const token = jwt.sign(
      { userId: newUser.id, username: newUser.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

// Login user
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const users = readUsers();
    const user = users.find(u => u.username === username);

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Detect from base64 image
app.post('/api/detect', (req, res) => {
  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No image data provided' });
    }

    setTimeout(() => {
      const result = simulateDetection();
      
      res.json({
        success: true,
        result,
        timestamp: new Date().toISOString()
      });
    }, 1000);

  } catch (error) {
    console.error('Detection error:', error);
    res.status(500).json({
      error: 'Detection failed',
      message: error.message
    });
  }
});

// Get all available gestures
app.get('/api/detect/gestures', (req, res) => {
  res.json({
    gestures: SIGN_LANGUAGE_GESTURES
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
initializeApp();

app.listen(PORT, () => {
  console.log('🚀 SignSense Backend running on port ' + PORT);
  console.log('📍 Health check: http://localhost:' + PORT + '/api/health');
});
