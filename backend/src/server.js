
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: "http://localhost:5173",
}));

app.use(express.json());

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

// Start server
app.listen(PORT, () => {
  console.log(`SAMS backend running at http://localhost:${PORT}`);
});
