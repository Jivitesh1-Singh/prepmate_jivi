const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: { type: String, required: true },
  resumeUrl: { type: String, default: null },
  resumeText: { type: String, default: null },
  resumeParsedAt: { type: Date, default: null },
  bio: { type: String, default: "" },
  skills: { type: [String], default: [] },
  projects: { 
    type: [{ 
      title: String, 
      description: String, 
      technologies: [String], 
      focus: String,
      link: String 
    }], 
    default: [] 
  },
  interviewIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Interview" }],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", UserSchema);
