
const express = require("express");
const db = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
console.log("Subject routes loaded successfully");
// Create a new subject
router.post("/", authMiddleware, async (req, res) => {
    console.log("POST /api/subjects route reached");
    try {
        const {
            subject_name,
            subject_code,
            instructor,
            credits,
            semester,
            color
        } = req.body;

        // Validate required field
        if (!subject_name || !subject_name.trim()) {
            return res.status(400).json({
                message: "Subject name is required"
            });
        }

        // Insert subject for the logged-in student
        const [result] = await db.execute(
            `INSERT INTO subjects
            (user_id, subject_name, subject_code, instructor, credits, semester, color)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user.id,
                subject_name.trim(),
                subject_code || null,
                instructor || null,
                credits ?? null,
                semester ?? null,
                color || null
            ]
        );

        return res.status(201).json({
            message: "Subject created successfully!",
            subject: {
                id: result.insertId,
                user_id: req.user.id,
                subject_name: subject_name.trim(),
                subject_code: subject_code || null,
                instructor: instructor || null,
                credits: credits ?? null,
                semester: semester ?? null,
                color: color || null
            }
        });

    } catch (error) {
        console.error("Create subject error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});
//get all subjects
router.get("/", authMiddleware, async (req, res) => {
    try {
        const [subjects] = await db.execute(
            `SELECT id, subject_name, subject_code, instructor, credits, semester, color 
        FROM subjects WHERE user_id = ?
        ORDER BY id DESC`,
    [req.user.id]
);
return res.status(200).json({
    message : "all subjects retrieved successfully",
    count: subjects.length,
    subjects: subjects
});
} catch(error){
    console.error("get subjects error", error);
    return res.status(500).json({
        message : "Internal server error"
    });
        }
});
router.put("/:id",authMiddleware, async (req, res) => {
    try{
        const{ id} = req.params;
        const{
            subject_name,
            subject_code,
            instructor,
            credits,
            semester,
            color
        } = req.body;
        //validation of updated subject
        if(!subject_name || typeof subject_name !== "string" || !subject_name.trim()) {
            return res.status(400).json({
                message: "subject name is required"
            });
        }
        const[result] = await db.execute(
            `UPDATE subjects
            SET subject_name = ?,
                subject_code = ?,
                instructor = ?,
                credits = ?,
                semester = ?,
                color = ?
                where id = ? and user_id = ?`,
                [subject_name.trim(),
                subject_code || null,
                instructor || null,
                credits ?? null,
                semester ?? null,
                color || null,
                id,req.user.id   
                ]
        );
        if (result.affectedRows ===0){
            return res.status(404).json({
                message: "subject not found or you are not authorized to update it"
            });
        }
        return res.status(200).json ({
            message: "subject updated successfully",
        });
    } catch(error) {
        console.error("update subject error", error);
        return res.status(500).json({
            message:"Internal server error"
        });
    }
});
router.delete("/:id", authMiddleware, async(req, res) => {
    try{
        const{ id } = req.params;
        const [result] = await db.execute(
            `DELETE FROM subjects
            WHERE id = ? AND user_id=?`,
            [id, req.user.id]
        );
        if(result.affectedRows ===0){
            return res.status(404).json({  message: "subject not found" });
        }   
return res.status(200).json({ message: "subject deleted successfully"});
} catch(error){
    console.error("delete subject error:", error);
    return res.status(500).json({
        message: "Internal server error"
    });
}
});
module.exports = router;


