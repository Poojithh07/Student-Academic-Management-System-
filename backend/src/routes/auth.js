
const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../config/db");
const jwt = require("jsonwebtoken");

const router = express.Router();

// STUDENT REGISTRATION
router.post("/register", async (req, res) => {
    try {
        // 1. Get student details from request
        const { name, email, password } = req.body;

        // 2. Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required",
            });
        }

        // 3. Validate email format
        const normalizedEmail = email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address",
            });
        }

        // 4. Validate password length
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters",
            });
        }

        // 5. Check whether email already exists
        const [existingUsers] = await db.execute(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email is already registered",
            });
        }

        // 6. Hash the password
        const hashedPassword = await bcrypt.hash(password, 12);

        // 7. Insert student into MySQL
        const [result] = await db.execute(
            `INSERT INTO users (name, email, password_hash)
             VALUES (?, ?, ?)`,
            [name.trim(), normalizedEmail, hashedPassword]
        );

        // 8. Send success response
        return res.status(201).json({
            message: "Student registered successfully!",
            student: {
                id: result.insertId,
                name: name.trim(),
                email: normalizedEmail,
            },
        });

    } catch (error) {
        console.error("Registration error:", error);

        // Handle duplicate email constraint
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email is already registered",
            });
        }

        return res.status(500).json({
            message: "Internal server error",
        });
    }
});

module.exports = router;


// STUDENT LOGIN
router.post("/login", async (req, res) => {
    try {
        // 1. Get login details
        const { email, password } = req.body;

        // 2. Validate input
        if (!email || !password ||
            typeof email !== "string" ||
            typeof password !== "string") {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // 3. Find student in database
        const [users] = await db.execute(
            `SELECT id, name, email, password_hash
             FROM users
             WHERE email = ?`,
            [normalizedEmail]
        );

        // 4. Check whether student exists
        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        const student = users[0];

        // 5. Compare entered password with stored hash
        const passwordMatch = await bcrypt.compare(
            password,
            student.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        // 6. Generate JWT token
        const token = jwt.sign(
            {
                id: student.id,
                email: student.email,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h",
            }
        );

        // 7. Send successful login response
        return res.status(200).json({
            message: "Login successful!",
            token: token,
            student: {
                id: student.id,
                name: student.name,
                email: student.email,
            },
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
});
