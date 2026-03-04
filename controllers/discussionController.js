const Question = require("../models/Question");
const Answer = require("../models/Answer");
const fs = require('fs');
const path = require('path');

const getFileType = (file) => {
    if (!file) return null;
    const mimetype = file.mimetype;
    if (mimetype.includes('pdf')) return 'pdf';
    if (mimetype.includes('video')) return 'video';
    if (mimetype.includes('image')) return 'image';
    return 'other';
};

// --- GET ALL QUESTIONS ---
exports.getQuestions = async (req, res) => {
    try {
        const questions = await Question.find()
            .populate('user', 'fullName avatar')
            .sort({ createdAt: 1 });
        res.json(questions);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

// --- POST NEW QUESTION ---
exports.askQuestion = async (req, res) => {
    try {
        const userId = req.user?.id || req.body.user;
        if (!userId || userId === "undefined") {
            return res.status(400).json({ message: "User ID is required to post." });
        }

        const question = await Question.create({
            user: userId,
            description: req.body.description || " ", 
            file: req.file ? req.file.filename : null,
            fileType: getFileType(req.file),
            fileName: req.file ? req.file.originalname : null
        });

        const populated = await Question.findById(question._id).populate('user', 'fullName avatar');
        res.status(201).json(populated);
    } catch (err) { 
        console.error("Upload Error:", err);
        res.status(500).json({ message: err.message }); 
    }
};

// --- REACTIONS ---
exports.reactToQuestion = async (req, res) => {
    try {
        const { emoji } = req.body;
        const userId = req.user?.id || req.body.user;
        const question = await Question.findById(req.params.id);
        
        if (!question) return res.status(404).json({ message: "Post not found" });

        const existingIndex = question.reactions.findIndex(r => r.emoji === emoji && r.user.toString() === userId);
        if (existingIndex > -1) {
            question.reactions.splice(existingIndex, 1);
        } else {
            question.reactions.push({ emoji, user: userId });
        }

        await question.save();
        res.json(await question.populate('user', 'fullName avatar'));
    } catch (err) { res.status(500).json({ message: err.message }); }
};

// --- EDIT & DELETE ---
exports.editQuestion = async (req, res) => {
    try {
        const updateData = { description: req.body.description };
        if (req.file) {
            updateData.file = req.file.filename;
            updateData.fileName = req.file.originalname;
            updateData.fileType = getFileType(req.file);
        }
        const updated = await Question.findByIdAndUpdate(req.params.id, updateData, { new: true }).populate('user', 'fullName avatar');
        res.json(updated);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.deleteQuestion = async (req, res) => {
    try {
        await Question.findByIdAndDelete(req.params.id);
        res.json({ message: "Deleted successfully" });
    } catch (err) { res.status(500).json({ message: err.message }); }
};

// --- ANSWERS / REPLIES ---
exports.getAnswers = async (req, res) => {
    try {
        const answers = await Answer.find({ questionId: req.params.id }).populate('user', 'fullName avatar');
        res.json(answers);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.answerQuestion = async (req, res) => {
    try {
        const userId = req.user?.id || req.body.user;
        const answer = await Answer.create({
            questionId: req.params.id,
            user: userId,
            text: req.body.text,
            file: req.file ? req.file.filename : null
        });
        res.status(201).json(await answer.populate('user', 'fullName avatar'));
    } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.likeAnswer = async (req, res) => {
    try {
        const answer = await Answer.findByIdAndUpdate(req.params.id, { $inc: { likes: 1 } }, { new: true });
        res.json(answer);
    } catch (err) { res.status(500).json({ message: err.message }); }
};