import express from "express";
import {
  getAllPatrols,
  getPatrolById,
  createPatrol,
  updatePatrol,
  deletePatrol,
} from "../models/patrolModel.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// GET all patrols
router.get("/", async (req, res) => {
  try {
    const patrols = await getAllPatrols();
    res.json({
      success: true,
      count: patrols.length,
      data: patrols,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET patrol by ID
router.get("/:id", async (req, res) => {
  try {
    const patrol = await getPatrolById(req.params.id);
    if (!patrol) {
      return res.status(404).json({
        success: false,
        error: "Patrol not found",
      });
    }
    res.json({
      success: true,
      data: patrol,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST create new patrol with image upload
router.post("/", upload.single("floor_image"), async (req, res) => {
  try {
    const { name, location } = req.body;

    // Basic validation
    if (!name || !location) {
      return res.status(400).json({
        success: false,
        error: "Name and location are required",
      });
    }

    // Validate that floor image is provided
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Floor image is required",
      });
    }

    // Add image path
    const patrolData = {
      name,
      location,
      floor_image: `/uploads/${req.file.filename}`,
    };

    const insertId = await createPatrol(patrolData);
    res.status(201).json({
      success: true,
      message: "Patrol created successfully",
      data: { id: insertId },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// PUT update patrol with optional image upload
router.put("/:id", upload.single("floor_image"), async (req, res) => {
  try {
    const patrolData = { ...req.body };

    // Add image path if new file was uploaded
    if (req.file) {
      patrolData.floor_image = `/uploads/${req.file.filename}`;
    }

    const affectedRows = await updatePatrol(req.params.id, patrolData);
    if (affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: "Patrol not found",
      });
    }
    res.json({
      success: true,
      message: "Patrol updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// DELETE patrol
router.delete("/:id", async (req, res) => {
  try {
    const affectedRows = await deletePatrol(req.params.id);
    if (affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: "Patrol not found",
      });
    }
    res.json({
      success: true,
      message: "Patrol deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
