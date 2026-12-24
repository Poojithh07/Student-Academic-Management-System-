const express = require("express");
const db = require("../config/db");
const authMiddleware = require("../middleware/authMiddleware");


const router = express.Router();
//Add material to a subject
router.post("/", authMiddleware, async (req, res) => {
    try{
        const {
        subject_id,title,description,material_type,file_url} = req.body;
        //Validation
        if(!subject_id || !title || !material_type || !file_url){
            return res.status(400).json({
                message:" Details not filled"
            });
        }
     const allowedDoc = [ "pdf","video","link","other"];
     if(!allowedDoc.includes(material_type)){
        return res.status(400).json({
            message : "Invalid materiall type"
        });
    }
    //Validation
    const [subjects] = await db.execute(
        `SELECT id FROM subjects WHERE id = ? AND user_id = ?`,
        [subject_id,req.user.id]
    );
    if(subjects.length === 0){
        return res.status(404).json({
            message :"subject not found"
        });
    }
    //Insert material
    const [result] = await db.execute(
        `INSERT INTO MATERIALS
        (subject_id, title, description, material_type, file_url)
        VALUES(?, ?, ?, ?, ?)`,
        [ subject_id,title.trim(),description || null, material_type,file_url.trim()]
    );
    return res.status(201).json({
        message: "Study materials uploaded",
        material:{
         id: result.insertId,
                subject_id,
                title: title.trim(),
                description: description || null,
                material_type,
                file_url: file_url.trim()
        }
    });
    }catch (error){console.error("Add material error:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }

});
//Get all materials of logged-in student
router.get("/", authMiddleware, async (req, res) => {
    try {
        const [materials] = await db.execute(
            `SELECT
                m.id,
                m.subject_id,
                s.subject_name,
                s.subject_code,
                m.title,
                m.description,
                m.material_type,
                m.file_url
            FROM materials m
            INNER JOIN subjects s
                ON m.subject_id = s.id
            WHERE s.user_id = ?
            ORDER BY s.subject_name, m.id DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            total_materials: materials.length,
            materials
        });

    } catch (error) {
        console.error("Get materials error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});
//Get materials for a particular subject
router.get("/subject/:subjectId", authMiddleware, async (req, res) => {
    try {
        const { subjectId } = req.params;

        // Check whether the subject belongs to the logged-in student
        const [subjectRows] = await db.execute(
            `SELECT id, subject_name
             FROM subjects
             WHERE id = ? AND user_id = ?`,
            [subjectId, req.user.id]
        );

        if (subjectRows.length === 0) {
            return res.status(404).json({
                message: "Subject not found"
            });
        }

        // Fetch materials for that subject
        const [materials] = await db.execute(
            `SELECT *
             FROM materials
             WHERE subject_id = ?
             ORDER BY id DESC`,
            [subjectId]
        );

        return res.status(200).json({
            subject: subjectRows[0].subject_name,
            subject_id: Number(subjectId),
            total_materials: materials.length,
            materials
        });

    } catch (error) {
        console.error("Get subject materials error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});
//Delete a material
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        // Check whether the material belongs to the logged-in student
        const [materials] = await db.execute(
            `SELECT m.id
             FROM materials m
             INNER JOIN subjects s ON m.subject_id = s.id
             WHERE m.id = ? AND s.user_id = ?`,
            [id, req.user.id]
        );

        if (materials.length === 0) {
            return res.status(404).json({
                message: "Material not found"
            });
        }

        // Delete the material
        await db.execute(
            `DELETE FROM materials WHERE id = ?`,
            [id]
        );

        return res.status(200).json({
            message: "Material deleted successfully"
        });

    } catch (error) {
        console.error("Delete material error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});



module.exports = router;

    