const Question = require("../models/Question");
const Answer = require("../models/Answer");
const fs = require('fs');
const path = require('path');

const getFileType = (file) => {
    if (!file) return null;
    const mimetype = file.mimetype;
    if (mimetype.includes('pdf')) return 'pdf';
    if (mimetype.includes('image')) return 'image';
    return 'other';
};

exports.askQuestion = async (req, res) => {
    try {
        const question = await Question.create({
            user: req.user.id,
            title: req.body.title || "Group Chat",
            description: req.body.description,
            file: req.file ? req.file.filename : null,
            fileType: getFileType(req.file),
            fileName: req.file ? req.file.originalname : null,
            reactions: []
        });
        const populated = await question.populate('user', 'fullName avatar');
        res.status(201).json(populated);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.editQuestion = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);
        if (!question) return res.status(404).json({ message: "Not found" });
        if (question.user.toString() !== req.user.id) return res.status(403).json({ message: "Unauthorized" });

        if (req.body.description) question.description = req.body.description;

        if (req.file) {
            // Delete old physical file if it exists
            if (question.file) {
                const oldPath = path.join(__dirname, '../uploads/', question.file);
                if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
            }
            question.file = req.file.filename;
            question.fileType = getFileType(req.file);
            question.fileName = req.file.originalname;
        }

        await question.save();
        res.json(await question.populate('user', 'fullName avatar'));
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteQuestion = async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);
        if (!question) return res.status(404).json({ message: "Not found" });
        if (question.user.toString() !== req.user.id) return res.status(403).json({ message: "Unauthorized" });

        // Delete the physical file
        if (question.file) {
            const filePath = path.join(__dirname, '../uploads/', question.file);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }

        await Answer.deleteMany({ questionId: question._id });
        await question.deleteOne();
        res.json({ message: "Deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// ... keep getQuestions and reactToQuestion as they were in the previous working version