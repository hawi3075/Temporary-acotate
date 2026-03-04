const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

/* ---------------- REGISTER USER ---------------- */
exports.register = async (req, res) => {
  try {
    // Destructuring all fields including phone from the request body
    const { fullName, email, phone, password, role } = req.body;

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: "User already exists" });

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user with phone number included
    user = new User({
      fullName,
      email,
      phone, 
      password: hashedPassword,
      role: role || 'student'
    });

    await user.save();
    res.status(201).json({ message: "User registered successfully!" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ---------------- LOGIN USER ---------------- */
exports.login = async (req, res) => {
  try {
    // Note: Even though frontend sends phone, we primarily verify via email/password
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid Credentials" });

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid Credentials" });

    // Generate JWT Token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Send back token and full user info (including phone)
    res.json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ---------------- GET PROFILE ---------------- */
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: "User not found" });

    // Get stats for the dashboard
    const totalBooks = await mongoose.model('Book').countDocuments();
    const Borrow = mongoose.model('Borrow');
    const borrowedCount = await Borrow.countDocuments({ user: req.user.id, status: 'borrowed' });

    res.json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        bio: user.bio || "Books are a uniquely portable magic.",
        avatar: user.avatar || ""
      },
      libraryStats: {
        totalBooksInSystem: totalBooks,
        booksYouHaveBorrowed: borrowedCount
      },
      message: `Welcome back, ${user.fullName}`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/* ---------------- UPDATE PROFILE ---------------- */
exports.updateProfile = async (req, res) => {
  try {
    const { fullName, phone, bio, avatar } = req.body;
    
    // Update user profile including phone number
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { fullName, phone, bio, avatar } },
      { new: true }
    ).select('-password');

    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};