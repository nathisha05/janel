const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Admin credentials (in a real app, store this securely)
const ADMIN_CREDENTIALS = {
    email: 'admin@gmail.com',
    password: 'admin123' // In production, hash this password
};

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/banking_system', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// User Schema
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0 },
    transactions: [{
        type: { type: String, enum: ['deposit', 'withdraw'] },
        amount: Number,
        date: { type: Date, default: Date.now }
    }]
});

const User = mongoose.model('User', userSchema);

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// Routes
// Admin Login
app.post('/api/admin/login', (req, res) => {
    const { email, password } = req.body;
    
    console.log('Login attempt with:', { email }); // Log the attempt
    
    // Case-insensitive email comparison
    if (email && email.toLowerCase() === ADMIN_CREDENTIALS.email.toLowerCase() && 
        password === ADMIN_CREDENTIALS.password) {
        const token = jwt.sign(
            { email: ADMIN_CREDENTIALS.email, role: 'admin' }, 
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '1h' }
        );
        console.log('Admin login successful');
        return res.json({ 
            token,
            message: 'Login successful',
            email: ADMIN_CREDENTIALS.email
        });
    } else {
        console.log('Login failed - Invalid credentials');
        return res.status(401).json({ 
            message: 'Invalid credentials',
            expected: ADMIN_CREDENTIALS.email,
            received: email
        });
    }
});

// User Registration
app.post('/api/register', async (req, res) => {
    try {
        const { email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const user = new User({
            email,
            password: hashedPassword
        });
        
        await user.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        if (error.code === 11000) {
            res.status(400).json({ message: 'Email already exists' });
        } else {
            res.status(500).json({ message: 'Error registering user' });
        }
    }
});

// User Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
            { userId: user._id, email: user.email, role: 'user' },
            process.env.JWT_SECRET || 'your-secret-key'
        );
        
        res.json({ token, email: user.email, balance: user.balance });
    } catch (error) {
        res.status(500).json({ message: 'Error logging in' });
    }
});

// Get user details
app.get('/api/user', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'user') return res.sendStatus(403);
        
        const user = await User.findById(req.user.userId)
            .select('-password -__v');
            
        if (!user) return res.status(404).json({ message: 'User not found' });
        
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching user data' });
    }
});

// Update balance (deposit/withdraw)
app.post('/api/transaction', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'user') return res.sendStatus(403);
        
        const { type, amount } = req.body;
        if (!['deposit', 'withdraw'].includes(type) || isNaN(amount) || amount <= 0) {
            return res.status(400).json({ message: 'Invalid transaction data' });
        }
        
        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ message: 'User not found' });
        
        if (type === 'withdraw' && user.balance < amount) {
            return res.status(400).json({ message: 'Insufficient funds' });
        }
        
        user.balance += type === 'deposit' ? amount : -amount;
        user.transactions.push({ type, amount });
        
        await user.save();
        res.json({ 
            message: 'Transaction successful', 
            balance: user.balance 
        });
    } catch (error) {
        res.status(500).json({ message: 'Error processing transaction' });
    }
});

// Admin route to get all users
app.get('/api/admin/users', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.sendStatus(403);
        
        const users = await User.find({}, 'username balance');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users' });
    }
});

// Admin route to add user
app.post('/api/admin/users', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') return res.sendStatus(403);
        
        const { email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const user = new User({
            email,
            password: hashedPassword,
            balance: 0
        });
        
        await user.save();
        res.status(201).json({ message: 'User created successfully' });
    } catch (error) {
        if (error.code === 11000) {
            res.status(400).json({ message: 'Email already exists' });
        } else {
            res.status(500).json({ message: 'Error creating user' });
        }
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
