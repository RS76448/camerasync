import express from "express";
import {
  getPatrolLines,
  savePatrolLines,
  deletePatrolLines,
  getAllPatrolLines,
} from "../models/patrolLineModel.js";

const router = express.Router();

// GET lines data for a specific patrol
router.get("/patrol/:patrolId", async (req, res) => {
  try {
    const patrolLines = await getPatrolLines(req.params.patrolId);
    if (!patrolLines) {
      return res.json({ success: true, data: { lines: [] } });
    }

    // Handle JSON data (MySQL JSON fields are already parsed)
    let linesData = [];
    if (patrolLines.lines_data) {
      try {
        // Check if it's already an object or needs parsing
        if (typeof patrolLines.lines_data === "string") {
          linesData = JSON.parse(patrolLines.lines_data);
        } else {
          linesData = patrolLines.lines_data;
        }
      } catch (parseError) {
        linesData = [];
      }
    }

    res.json({
      success: true,
      data: {
        id: patrolLines.id,
        patrol_id: patrolLines.patrol_id,
        lines: linesData,
        created_at: patrolLines.created_at,
        updated_at: patrolLines.updated_at,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST/PUT save lines data for a patrol
router.post("/patrol/:patrolId", async (req, res) => {
  try {
    const { lines } = req.body;
    const patrolId = req.params.patrolId;

    if (!lines || !Array.isArray(lines)) {
      return res.status(400).json({
        success: false,
        error: "Lines data is required and must be an array",
      });
    }

    const result = await savePatrolLines(patrolId, lines);

    res.json({
      success: true,
      message: "Lines saved successfully",
      data: {
        patrol_id: patrolId,
        lines_count: lines.length,
        result: result,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE lines data for a patrol
router.delete("/patrol/:patrolId", async (req, res) => {
  try {
    const affectedRows = await deletePatrolLines(req.params.patrolId);
    if (affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, error: "No lines data found for this patrol" });
    }
    res.json({ success: true, message: "Lines data deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET all patrol lines (for admin/debugging)
router.get("/", async (req, res) => {
  try {
    const allPatrolLines = await getAllPatrolLines();
    const formattedData = allPatrolLines.map((item) => ({
      id: item.id,
      patrol_id: item.patrol_id,
      lines: JSON.parse(item.lines_data),
      created_at: item.created_at,
      updated_at: item.updated_at,
    }));

    res.json({ success: true, data: formattedData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
