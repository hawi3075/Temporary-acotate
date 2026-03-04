const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 1. Initialize Environment
dotenv.config();
const app = express();

// 2. Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Setup Uploads Folder
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}
app.use('/uploads', express.static(uploadDir));

// --- STEP 4: REGISTER MODELS FIRST (CRITICAL ORDER) ---
// This registers the "User" schema so .populate('user') doesn't fail
require('./models/User'); 
require('./models/Question');
require('./models/Answer');

// --- STEP 5: IMPORT CONTROLLER AFTER MODELS ---
const discussionCtrl = require('./controllers/discussionController');

// 6. Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Atlas Connected Successfully"))
  .catch((err) => console.error("❌ DB Connection Error:", err.message));

// 7. Multer Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// --- STEP 8: INTEGRATED API ROUTES ---
// We check if controller functions exist to prevent "TypeError: handler must be a function"
if (discussionCtrl && discussionCtrl.getQuestions) {
    
    // --- QUESTIONS ---
    app.get("/api/discussion/questions", discussionCtrl.getQuestions);
    app.post("/api/discussion/ask", upload.single('file'), discussionCtrl.askQuestion);
    app.put("/api/discussion/edit/:id", upload.single('file'), discussionCtrl.editQuestion);
    app.delete("/api/discussion/delete/:id", discussionCtrl.deleteQuestion);

    // --- REACTIONS ---
    app.post("/api/discussion/react/:id", discussionCtrl.reactToQuestion);

    // --- ANSWERS ---
    app.get("/api/discussion/answers/:id", discussionCtrl.getAnswers);
    app.post("/api/discussion/answer/:id", upload.single('file'), discussionCtrl.answerQuestion);
    app.post("/api/discussion/answers/like/:id", discussionCtrl.likeAnswer);

} else {
    console.error("❌ CRITICAL ERROR: Controller functions are undefined. Verify your exports!");
}

// 9. Start Server ttt
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 System Online: Port ${PORT}`);
});