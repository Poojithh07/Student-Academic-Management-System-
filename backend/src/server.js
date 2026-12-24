
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const authRoutes = require("./routes/auth");
const subjectRoutes = require("./routes/subjects");
const attendanceRoutes = require("./routes/attendance");
const materialRoutes = require("./routes/materials");
const authMiddleware = require("./middleware/authMiddleware");
const db = require("./config/db");
console.log("Database object:", typeof db);
console.log("getConnection method:", typeof db.getConnection);
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: "http://localhost:5173",
}));
console.log("Auth:", typeof authRoutes);
console.log("Subjects:", typeof subjectRoutes);
console.log("Attendance:", typeof attendanceRoutes);
console.log("Materials:", typeof materialRoutes);

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/materials", materialRoutes);

// Welcome route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SAMS Backend API!",
    status: "Running successfully",
  });
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    application: "SAMS",
  });
});
// Start server after checking MySQL connection
async function startServer() {
    try {
        const connection = await db.getConnection();

        console.log("MySQL connected successfully!");

        connection.release();
// Start server
app.listen(PORT, () => {
  console.log(`SAMS backend running at http://localhost:${PORT}`);
});
  } catch (error) {
        console.error("MySQL connection failed:", error.message);
        process.exit(1);
    }
}

app.get("/api/protected", authMiddleware, (req, res) => {
    res.json({
        message: "Welcome! You are authenticated.",
        student: req.user,
    });
});
startServer();