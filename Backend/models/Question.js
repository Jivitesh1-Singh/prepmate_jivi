const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  qid: { type: String, required: true, unique: true },
  text: String,
  choices: Array,
  answer: mongoose.Mixed,
  difficulty: String,
  topic: String,
  company: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Question', QuestionSchema);


