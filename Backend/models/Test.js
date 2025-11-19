const mongoose = require('mongoose');

const AnswerSchema = new mongoose.Schema({
  qid: String,
  question: String,
  topic: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  expected_answer: String,
  rubric_points: [String],
  userAnswer: String,
  score: { type: Number, default: 0 },
  feedback: String
}, { _id: false });

const TestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: String,
  type: { type: String, enum: ['resume_based', 'topic_based', 'custom'], default: 'resume_based' },
  company: { type: String, default: null },
  questions: [AnswerSchema],
  timeLimitSec: { type: Number, default: 600 }, // 10 minutes
  startedAt: Date,
  submittedAt: Date,
  durationSec: Number,
  totalScore: { type: Number, default: 0 },
  maxPossibleScore: { type: Number, default: 5 }
}, { timestamps: true });

module.exports = mongoose.model('Test', TestSchema);
