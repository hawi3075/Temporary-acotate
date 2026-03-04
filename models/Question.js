const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: false }, // Validation Fix
  title: { type: String, default: "New Discussion" },
  file: { type: String },
  fileName: { type: String },
  fileType: { type: String },
  reactions: [{
    emoji: String,
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }]
}, { timestamps: true });

module.exports = mongoose.models.Question || mongoose.model('Question', QuestionSchema);