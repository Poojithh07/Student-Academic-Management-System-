const express = require("express");
const db = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
//Mark attendance for a subject
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { subject_id, attendance_date, status, topic } = req.body;
        //validation
        if(!subject_id || !attendance_date || !status) {
            return res.status(400).json({ message: "subject_id, attendance_date and status are required" });
        }
        const allowedStatuses = ["present", "absent", "no_class"];
        if(!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: "Status is not clear."});
        }
        //check if subject belongs to the logged-in student
        const [subjects] = await db.execute(
            `SELECT id FROM subjects WHERE id = ? AND user_id = ?`,
            [subject_id, req.user.id]
        );
        if(subjects.length === 0) {
            return res.status(404).json({ message: "Subject not found for the logged-in student"});
        }
        //Insert attendance record
        const [result] = await db.execute(
            `INSERT INTO attendance
            (subject_id, attendance_date, status, topic)
            VALUES(?, ?, ?, ?)`,
            [subject_id, attendance_date, status, topic || null]
        );
        return res.status(200).json({
            message: "Attendance marked successfully",
            attendance: {
                id: result.insertId,
                subject_id,
                attendance_date,
                status,
                topic: topic || null
            }
            });
    } catch (error) {
        console.error("Mark attendance error", error);
        if(error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ message: "Attendance for this subject on this date has already been marked" });
    }
    return res.status(500).json({
        message: "internal server error"
    });
    }
});
//Get today's attendance for the logged-in student
router.get("/today", authMiddleware, async (req, res) => {
    try {
        const[rows] = await db.execute(
            `SELECT s.id AS subject_id,s.subject_name,s.subject_code,a.id AS attendance_id,a.attendance_date,a.status,a.topic
            FROM subjects s
            LEFT JOIN attendance a
            ON s.id = a.subject_id AND a.attendance_date = CURDATE()
            WHERE s.user_id = ?
            ORDER BY s.subject_name`,
            [req.user.id]
        );
        const subjects = rows.map((row) => ({
            subject_id: row.subject_id,
            subject_name: row.subject_name,
            subject_code: row.subject_code,
            attendance: row.attendance_id ? {
                id: row.attendance_id,
                status: row.status,
                topic: row.topic
            } : null,
            pending: !row.attendance_id
        }));
        return res.status(200).json({
            date:new Date().toISOString().slice(0,10),
            count: subjects.length,
            subjects
        });
    } catch (error) { console.error("Get today's attendance error", error);
                return res.status(500).json({
                    message: "Internal server error"
                });
        }
});
//Get attendance history for the logged-in student
router.get("/subject/:subjectId", authMiddleware, async (req, res) => {
try{
    const { subjectId } = req.params;
    //validation
    const [subjects] = await db.execute(
        `SELECT id, subject_name FROM subjects WHERE id = ? AND user_id = ?`,
        [subjectId, req.user.id]
    );
    if ( subjects.length === 0) {
        return res.status(404).json({ message: "Subject not found" });
    }
    //Get attendance history
    const [records] = await db.execute(
        `SELECT id, attendance_date, status, topic
        FROM attendance
        WHERE subject_id = ?
        ORDER BY attendance_date DESC`,
        [subjectId]
    );
    //calculate percentage of attendance
    const [statsRows]= await db.execute(
        `SELECT COUNT(*) AS total_records,
        SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present,
        SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent,
        SUM(CASE WHEN status = 'no_class' THEN 1 ELSE 0 END) AS no_class
        FROM attendance
        WHERE subject_id = ?`,
        [subjectId]
    );
    const stats = statsRows[0];
    const present = Number(stats.present) || 0;
    const absent = Number(stats.absent) || 0;
    const noClass = Number(stats.no_class) || 0;
    const totalConducted = present + absent;
    const percentage = totalConducted ===0 ?0:Number(((present/totalConducted)* 100).toFixed(2));

    return res.status(200).json({
        subject: subjects[0].subject_name,
        subject_id: Number(subjectId),
        stats: {
        total_records: Number(stats.total_records),
        present,
        absent,
        no_class: noClass,
        total_conducted: totalConducted,
        attendance_percentage: percentage
    },
        history: records
    });
} catch(error) {
    console.error("Get attendance history error", error);
    return res.status(500).json({
        message: "Internal server error"
        });
    }
});
module.exports = router;
        
