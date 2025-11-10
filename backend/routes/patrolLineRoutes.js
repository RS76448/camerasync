import express from "express";
import {
  getPatrolLines,
  savePatrolLines,
  deletePatrolLines,
  getAllPatrolLines,
} from "../models/patrolLineModel.js";
import { getCamerasByPatrolId } from "../models/cameraModel.js";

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

// GET lines data with camera sequence for a specific patrol
router.get("/patrol/:patrolId/with-cameras", async (req, res) => {
  try {
    const patrolId = req.params.patrolId;

    // Fetch lines
    const patrolLines = await getPatrolLines(patrolId);
    let lines = [];
    if (patrolLines && patrolLines.lines_data) {
      try {
        lines =
          typeof patrolLines.lines_data === "string"
            ? JSON.parse(patrolLines.lines_data)
            : patrolLines.lines_data;
      } catch (_) {
        lines = [];
      }
    }

    // Fetch cameras for patrol
    const cameras = await getCamerasByPatrolId(patrolId);

    // Build sequence using logic analogous to buildOrderedCameraSequence
    const cameraMap = Object.fromEntries(cameras.map((c) => [String(c.id), c]));

    const normalizedLines = Array.isArray(lines)
      ? lines
          .filter((l) => l && l.from != null && l.to != null)
          .map((l, idx) => ({
            id: l.id != null ? String(l.id) : String(idx + 1),
            from: String(l.from),
            to: String(l.to),
          }))
      : [];

    const orderedIds = [];
    if (normalizedLines.length > 0) {
      let currentLine =
        normalizedLines.find(
          (l) => !normalizedLines.some((ll) => ll.to === l.from)
        ) || normalizedLines[0];

      orderedIds.push(currentLine.from, currentLine.to);
      const used = new Set([currentLine.id]);

      // Chain through connected lines
      while (true) {
        const next = normalizedLines.find(
          (l) => l.from === currentLine.to && !used.has(l.id)
        );
        if (!next) break;
        orderedIds.push(next.to);
        used.add(next.id);
        currentLine = next;
      }

      // Append remaining jump connections
      const jumpConnections = normalizedLines.filter((l) => !used.has(l.id));
      for (const j of jumpConnections) {
        orderedIds.push(j.from, j.to);
      }
    }

    // Remove consecutive duplicates
    const finalIds = orderedIds.filter((id, i) => id !== orderedIds[i - 1]);

    // Map to response items
    const sequence = finalIds
      .map((id, i) => {
        const cam = cameraMap[id];
        if (!cam) return null;
        return {
          url:
            cam.camera_type === "video"
              ? "http://localhost:3000" + cam.external_link
              : cam.external_link,
          cam_name: cam.name,
          camera_id: cam.id,
          is_360_stream: cam.is_360_stream,
          startAngle: 0,
          endAngle: 360,
          rotationSpeed: 3,
          duration: 100000,
        };
      })
      .filter(Boolean);

    return res.json({
      success: true,
      data: {
        patrol_id: patrolId,
        sequence,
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
