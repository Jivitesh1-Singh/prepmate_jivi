const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get("/me", authMiddleware, userController.getMe);
router.put("/me", authMiddleware, userController.updateProfile);
router.post("/resume/text", authMiddleware, userController.uploadResumeText);
router.post(
  "/resume/file",
  authMiddleware,
  upload.single("resume"),
  userController.uploadResumeFile
);
router.get("/history", authMiddleware, userController.getHistory);
router.get("/dashboard", authMiddleware, userController.getDashboard);

module.exports = router;
