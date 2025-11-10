import express from "express";
import {
  getAllCameras,
  getCameraById,
  getCamerasByPatrolId,
  createCamera,
  updateCamera,
  deleteCamera,
} from "../models/cameraModel.js";

const router = express.Router();

// GET all cameras
router.get("/", async (req, res) => {
  try {
    const cameras = await getAllCameras();
    res.json({ success: true, data: cameras });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET cameras by patrol ID
router.get("/patrol/:patrolId", async (req, res) => {
  try {
    const cameras = await getCamerasByPatrolId(req.params.patrolId);
    res.json({ success: true, data: cameras });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET camera by ID
router.get("/:id", async (req, res) => {
  try {
    const camera = await getCameraById(req.params.id);
    if (!camera) {
      return res
        .status(404)
        .json({ success: false, error: "Camera not found" });
    }
    res.json({ success: true, data: camera });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST create new camera
router.post("/", async (req, res) => {
  try {
    const {
      patrol_id,
      name,
      ip,
      port,
      external_link,
      account,
      password,
      camera_type,
      live_stream,
      is_360_stream,
    } = req.body;

    // Basic validation
    if (!patrol_id || !name || !ip) {
      return res.status(400).json({
        success: false,
        error: "Patrol ID, name, and IP are required",
      });
    }

    const cameraData = {
      patrol_id,
      name,
      ip,
      port: port || 80,
      external_link: external_link || "",
      account: account || "",
      password: password || "",
      camera_type: camera_type || "normal",
      live_stream: live_stream || false,
      is_360_stream: is_360_stream === "true" || is_360_stream === true ? 1 : 0,
    };

    const insertId = await createCamera(cameraData);
    res.status(201).json({
      success: true,
      message: "Camera created successfully",
      data: { id: insertId },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// PUT update camera
router.put("/:id", async (req, res) => {
  try {
    const cameraData = { ...req.body };

    const affectedRows = await updateCamera(req.params.id, cameraData);
    if (affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: "Camera not found",
      });
    }
    res.json({
      success: true,
      message: "Camera updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// DELETE camera
router.delete("/:id", async (req, res) => {
  try {
    const affectedRows = await deleteCamera(req.params.id);
    if (affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: "Camera not found",
      });
    }
    res.json({ success: true, message: "Camera deleted successfully" });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
