import express from "express";
import upload from "../middleware/videoUpload.js";
import { createCamera, updateCamera } from "../models/cameraModel.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// POST upload video and create/update camera
router.post("/upload", upload.single("video"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No video file uploaded",
      });
    }

    const {
      patrol_id,
      name,
      ip,
      port,
      account,
      password,
      camera_type,
      live_stream,
      is_360_stream,
    } = req.body;

    // Validate required fields
    if (!patrol_id || !name) {
      return res.status(400).json({
        success: false,
        error: "patrol_id and name are required",
      });
    }

    // Create playable video URL
    const videoUrl = `/api/videos/${req.file.filename}`;

    // Prepare camera data
    const cameraData = {
      patrol_id: parseInt(patrol_id),
      name: name,
      ip: ip || "",
      port: parseInt(port) || 80,
      external_link: videoUrl, // This will be the playable video link
      account: account || "",
      password: password || "",
      camera_type: camera_type || "normal",
      live_stream: live_stream === "true" || false,
      is_360_stream: is_360_stream === "true" || is_360_stream === true ? 1 : 0,
    };

    // Create camera record
    const cameraId = await createCamera(cameraData);

    res.json({
      success: true,
      message: "Video uploaded and camera created successfully",
      data: {
        id: cameraId,
        video_url: videoUrl,
        camera: cameraData,
      },
    });
  } catch (error) {
    console.error("Error uploading video:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// PUT update camera with new video
router.put("/:cameraId/upload", upload.single("video"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "No video file uploaded",
      });
    }

    const cameraId = req.params.cameraId;
    const { name, ip, port, account, password, camera_type, live_stream } =
      req.body;

    // Create playable video URL
    const videoUrl = `/api/videos/${req.file.filename}`;

    // Prepare update data
    const updateData = {
      external_link: videoUrl,
    };

    // Add other fields if provided
    if (name) updateData.name = name;
    if (ip) updateData.ip = ip;
    if (port) updateData.port = parseInt(port);
    if (account) updateData.account = account;
    if (password) updateData.password = password;
    if (camera_type) {
      updateData.camera_type = camera_type;
      updateData.is_360_stream = camera_type === "360" ? 1 : 0;
    }
    if (live_stream !== undefined)
      updateData.live_stream = live_stream === "true";

    // Update camera record
    const affectedRows = await updateCamera(cameraId, updateData);

    if (affectedRows === 0) {
      return res.status(404).json({
        success: false,
        error: "Camera not found",
      });
    }

    res.json({
      success: true,
      message: "Video uploaded and camera updated successfully",
      data: {
        video_url: videoUrl,
        updated_fields: updateData,
      },
    });
  } catch (error) {
    console.error("Error updating camera with video:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET serve video files
router.get("/:filename", (req, res) => {
  try {
    const filename = req.params.filename;
    const videoPath = path.join(__dirname, "../video", filename);

    res.sendFile(videoPath, (err) => {
      if (err) {
        // Only log non-abort errors (abort errors are normal when video players stop)
        if (err.code !== "ECONNABORTED" && err.code !== "EPIPE") {
          console.error("Error serving video:", err);
        }
        // Only send error response if headers haven't been sent yet
        if (!res.headersSent) {
          res.status(404).json({
            success: false,
            error: "Video file not found",
          });
        }
      }
    });
  } catch (error) {
    console.error("Error serving video:", error);
    // Only send error response if headers haven't been sent yet
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
});

export default router;
