const User = require("../models/User");
const Interview = require("../models/Interview");
const { uploadFileToS3 } = require("../services/s3");
const { extractSkillsFromResume } = require("../services/openai");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
// get current user profile
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-passwordHash");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// update profile (name, bio, skills)
exports.updateProfile = async (req, res) => {
  try {
    const { name, bio, skills } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (bio) updates.bio = bio;
    if (skills)
      updates.skills = Array.isArray(skills)
        ? skills
        : skills.split(",").map((s) => s.trim());
    const user = await User.findByIdAndUpdate(req.userId, updates, {
      new: true,
    }).select("-passwordHash");
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// save resume text
exports.uploadResumeText = async (req, res) => {
  try {
    const { resumeText } = req.body;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { resumeText },
      { new: true }
    ).select("-passwordHash");
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// upload file (multer stores in memory) and upload to S3, then save URL in user
exports.uploadResumeFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file provided" });

    const file = req.file;
    const filename = `${req.userId}_${Date.now()}_${file.originalname}`;
    const url = await uploadFileToS3(file.buffer, filename, file.mimetype);

    let resumeText = "";

    if (file.mimetype === "application/pdf") {
      const data = await pdfParse(file.buffer);
      resumeText = data.text;
    } else if (
      file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      resumeText = result.value;
    } else if (file.mimetype === "text/plain") {
      // Handle text files
      resumeText = file.buffer.toString('utf-8');
    }

    // Extract skills from resume using OpenAI
    let extractedSkills = [];
    if (resumeText) {
      try {
        const skillsData = await extractSkillsFromResume(resumeText);
        // Flatten all skills into a single array
        extractedSkills = [
          ...skillsData.programming,
          ...skillsData.frameworks,
          ...skillsData.databases,
          ...skillsData.tools,
          ...skillsData.other
        ];
      } catch (error) {
        console.error('Failed to extract skills:', error);
        // Continue without skill extraction if OpenAI fails
      }
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { 
        resumeUrl: url, 
        resumeText,
        resumeParsedAt: new Date(),
        skills: extractedSkills.length > 0 ? extractedSkills : undefined
      },
      { new: true }
    ).select("-passwordHash");

    res.json({ 
      user, 
      resumeUrl: url, 
      parsedTextPreview: resumeText ? resumeText.slice(0, 500) : "No text extracted",
      extractedSkills: extractedSkills.length > 0 ? extractedSkills : null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Upload failed" });
  }
};

// get interview history list
exports.getHistory = async (req, res) => {
  try {
    const interviews = await Interview.find({ userId: req.userId }).sort({
      startedAt: -1,
    });
    res.json({ interviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// get dashboard data (user stats and recent interviews)
exports.getDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-passwordHash");
    if (!user) return res.status(404).json({ error: "User not found" });

    // Get recent interviews (last 5)
    const recentInterviews = await Interview.find({ userId: req.userId })
      .sort({ startedAt: -1 })
      .limit(5)
      .select('topic startedAt completedAt status score');

    // Get interview statistics
    const totalInterviews = await Interview.countDocuments({ userId: req.userId });
    const completedInterviews = await Interview.countDocuments({ 
      userId: req.userId, 
      status: 'completed' 
    });
    const averageScore = await Interview.aggregate([
      { $match: { userId: req.userId, status: 'completed', score: { $exists: true } } },
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);

    const dashboardData = {
      user: {
        name: user.name,
        email: user.email,
        skills: user.skills || [],
        resumeUrl: user.resumeUrl
      },
      stats: {
        totalInterviews,
        completedInterviews,
        averageScore: averageScore.length > 0 ? Math.round(averageScore[0].avgScore) : 0
      },
      recentInterviews
    };

    res.json(dashboardData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};
