const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const controller = require("../controllers/interviewController");

router.post("/start", auth, controller.startInterview);
router.post("/start-ai", auth, controller.startInterviewWithAI);
router.get("/:id", auth, controller.getInterview);
router.post("/:id/answer", auth, controller.saveAnswer);
router.post("/:id/save-answer", auth, controller.saveQuestionAnswer);
router.post("/:id/questions/:qid/approach", auth, controller.saveApproach);
router.post("/:id/submit", auth, controller.submitInterview);
router.post("/:id/hint", auth, controller.getHint);
router.delete("/:id", auth, controller.deleteInterview);

module.exports = router;
