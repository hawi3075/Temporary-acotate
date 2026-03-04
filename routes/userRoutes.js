const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/authMiddleware');
const User = require('../models/User');

// --- MULTER CONFIG ---
const storage = multer.diskStorage({
  // Ensure the 'uploads' folder exists in your root directory!
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    // Unique filename: avatar-userID-timestamp.ext
    cb(null, `avatar-${req.user.id}-${Date.now()}${path.extname(file.originalname)}`);
  }
});

// File filter to allow only images
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Not an image! Please upload only images.'), false);
  }
};

const upload = multer({ 
  storage, 
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 } // 2MB limit
});

// @route   GET /api/user/profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: "User not found" });
    
    // Format response to match frontend state
    res.json({
      user: {
        name: user.fullName, 
        email: user.email,
        bio: user.bio || "Welcome to your spiritual library.",
        profileImage: user.avatar || "", // Consistent naming
        location: user.location || "",
        createdAt: user.createdAt
      },
      books: [] // Replace with actual books fetch logic if needed
    });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

// @route   PUT /api/user/update
// Handles text updates (Name, Bio, Location)
router.put('/update', protect, async (req, res) => {
  try {
    const { name, bio, location } = req.body; 
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name) user.fullName = name;
    if (bio) user.bio = bio;
    if (location) user.location = location;
      
    const updatedUser = await user.save();
    res.json({
      name: updatedUser.fullName,
      email: updatedUser.email,
      bio: updatedUser.bio,
      profileImage: updatedUser.avatar,
      location: updatedUser.location
    });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

// @route   POST /api/user/upload-image
// Specifically for the (+) Plus Icon on the Avatar
router.post('/upload-image', protect, upload.single('profileImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a file" });
    }

    const user = await User.findById(req.user.id);
    // Construct URL (Make sure express.static('uploads') is set in server.js)
    const imageUrl = `http://localhost:5000/uploads/${req.file.filename}`;
    
    user.avatar = imageUrl;
    await user.save();

    res.json({ 
      message: "Image uploaded successfully",
      url: imageUrl 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;