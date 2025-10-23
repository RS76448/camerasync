import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { testConnection } from "./config/database.js";
import patrolRoutes from "./routes/patrolRoutes.js";
import cameraRoutes from "./routes/cameraRoutes.js";
import patrolLineRoutes from "./routes/patrolLineRoutes.js";
import videoRoutes from "./routes/videoRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use("/uploads", express.static("uploads"));

// Routes
app.get("/", (req, res) => {
  res.json({ message: "Welcome to Patrol Module API" });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// Sample API endpoint
app.get("/api/data", (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 1, name: "Sample Item 1" },
      { id: 2, name: "Sample Item 2" },
    ],
  });
});

// Patrol routes
app.use("/api/patrols", patrolRoutes);

// Camera routes
app.use("/api/cameras", cameraRoutes);

// Patrol lines routes
app.use("/api/patrol-lines", patrolLineRoutes);

// Video routes
app.use("/api/videos", videoRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

// Start server and test database connection
app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await testConnection();
});
