require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const interviewRoutes = require("./routes/interview");
const aiRoutes = require("./routes/ai");
const testRoutes = require("./routes/test");

const app = express();
const PORT = process.env.PORT || 5001;

app.use(express.json());

const rawOrigins = process.env.FRONTEND_URL || '';
const allowedOrigins = rawOrigins.split(',').map(o => o.trim()).filter(Boolean);
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl) or file:// (origin === null)
    if (!origin) return callback(null, true);
    if (allowedOrigins.length === 0) {
      return callback(new Error('Not allowed by CORS'));
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      return callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 204
};
app.use(cors(corsOptions));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/tests", testRoutes);

// Health check
app.get("/ping", (req, res) => res.json({ ok: true, ts: Date.now() }));

// Connect & start
async function start() {
  try {
    if (!process.env.MONGO_URI) {
      console.error("❌ MONGO_URI is not set in .env file");
      process.exit(1);
    }
    
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected");
    app.listen(PORT, () => {
      console.log(`✅ Server started on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err.message);
    if (err.message.includes('ECONNREFUSED')) {
      console.error("💡 Tip: Make sure MongoDB is running");
      console.error("   macOS: brew services start mongodb-community");
      console.error("   Or check your MONGO_URI in .env file");
    }
    process.exit(1);
  }
}

start();
