import express from "express";
import {
  getAllPatrols,
  getPatrolById,
  createPatrol,
  updatePatrol,
  deletePatrol,
} from "../models/patrolModel.js";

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

// POST create new patrol
router.post("/", async (req, res) => {
  try {
    const { name, location, status, notes } = req.body;

    // Basic validation
    if (!name || !location) {
      return res.status(400).json({
        success: false,
        error: "Name and location are required",
      });
    }

    const insertId = await createPatrol(req.body);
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

// PUT update patrol
router.put("/:id", async (req, res) => {
  try {
    const affectedRows = await updatePatrol(req.params.id, req.body);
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
