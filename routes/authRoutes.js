const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  getProfile, 
  updateProfile 
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/auth/register
// @desc    Register a new user (FullName, Email, Phone, Password)
router.post('/register', register);

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
router.post('/login', login);

// @route   GET /api/auth/profile
// @desc    Get logged-in user's profile data
router.get('/profile', protect, getProfile);

// @route   PUT /api/auth/profile/update
// @desc    Update user profile details (Bio, Avatar, Phone)
router.put('/profile/update', protect, updateProfile);

// --- DEBUG ROUTE ---
// If you go to http://localhost:5000/api/auth/test and see "Auth System OK", 
// then your routing is working perfectly.
router.get('/test', (req, res) => res.json({ message: "Auth System OK" }));

module.exports = router;