const mongoose = require("mongoose");

const QuestionSchema = new mongoose.Schema({
  qid: { type: String, required: true },
  role: { type: String, enum: ["warmup", "behavioral", "dsa", "resume"], default: "dsa" },
  prompt: { type: String, required: true },
  languageHint: { type: String, default: null },
  expected_answer: { type: String, default: null },
  rubric: { type: [String], default: [] },
  userApproach: { type: String, default: "" },
  userCode: { type: String, default: "" },
  codeLanguage: { type: String, default: null },
  timeComplexity: { type: String, default: "" },
  spaceComplexity: { type: String, default: "" },
  startAt: Date,
  approachSubmittedAt: Date,
  answeredAt: Date,
  timeTakenSec: Number,
  aiFeedback: mongoose.Schema.Types.Mixed,
  score: { type: Number, default: 0 },
  // Preserve existing fields for backward compatibility
  type: { type: String, enum: ["warmup", "dsa", "behavioral", "resume"], default: "dsa" },
  userAnswerText: String,
  audioUrl: String
}, { _id: false });

const InterviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  source: { type: String, enum: ["resume", "topic", "random"], default: "resume" },
  topic: String,
  difficulty: { type: String, default: "medium" },
  company: String,
  questions: [QuestionSchema],
  startedAt: { type: Date, default: Date.now },
  endedAt: Date,
  totalScore: Number,
  status: { type: String, enum: ["in_progress", "submitted", "graded"], default: "in_progress" },
  // Preserve existing fields for backward compatibility
  finishedAt: Date,
  finalFeedback: String,
  // Add field for debugging OpenAI responses
  aiRaw: mongoose.Schema.Types.Mixed
}, { timestamps: true });

module.exports = mongoose.model("Interview", InterviewSchema);
