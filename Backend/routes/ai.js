const express = require("express");
const router = express.Router();
const aiController = require("../controllers/aiController");
const authMiddleware = require("../middleware/authMiddleware");

// Generate interview questions based on user's resume
router.post("/questions", authMiddleware, aiController.generateQuestions);

// Get interview feedback
router.post("/feedback", authMiddleware, aiController.getFeedback);

// Extract skills from resume text
router.post("/extract-skills", authMiddleware, aiController.extractSkills);

// NEW: Parse resume and extract skills + projects, update user profile
router.post("/parse-resume", authMiddleware, aiController.parseResumeSkills);

// NEW: Generate quiz questions based on user's resume skills and projects
router.get("/resume-questions", authMiddleware, aiController.generateQuestionsFromResume);

// NEW: Generate quiz questions based on selected topics
router.post("/topics-questions", authMiddleware, aiController.generateQuestionsFromTopics);

// Resume parsing preview (PDF/DOCX) -> text + skills
router.post("/parse-resume-preview", authMiddleware, aiController.parseResumePreview);

module.exports = router;
