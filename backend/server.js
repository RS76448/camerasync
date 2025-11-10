import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { testConnection } from "./config/database.js";
import patrolRoutes from "./routes/patrolRoutes.js";
import cameraRoutes from "./routes/cameraRoutes.js";
import patrolLineRoutes from "./routes/patrolLineRoutes.js";
import videoRoutes from "./routes/videoRoutes.js";
import mediaMTXStreamer from "./routes/mediaMTXStreamer.js";
import { cameraViewSyncService } from "./services/cameraViewSync.js";
dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 5000;

// Middleware
// Configure CORS to allow ngrok and localhost
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    
    // Allow all origins for development (you can restrict this in production)
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD', 'PATCH'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
    'ngrok-skip-browser-warning' // ngrok specific header
  ],
  exposedHeaders: ['Content-Length', 'X-JSON'],
  maxAge: 86400, // 24 hours
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

// Add additional headers for WebSocket and ngrok compatibility
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, ngrok-skip-browser-warning');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.status(204).send();
  }
  
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/mediaMTXStreamer', mediaMTXStreamer);

// Serve uploaded files statically
app.use("/uploads", express.static("uploads"));

// Routes
app.get("/", (req, res) => {
  res.json({ message: "Welcome to Patrol Module API" });
});

app.get("/api/health", (req, res) => {
  res.json({ 
    status: "OK", 
    message: "Server is running",
    cors: "enabled",
    websocket: "available at /ws/camera-sync",
    origin: req.headers.origin || "no-origin",
    host: req.headers.host
  });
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

// WebSocket test endpoint
app.get("/api/ws-test", (req, res) => {
  res.json({
    message: "WebSocket server is running",
    path: "/ws/camera-sync",
    protocol: "ws:// for localhost, wss:// for ngrok",
    clients: cameraViewSyncService.getClientsCount ? cameraViewSyncService.getClientsCount() : 0,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Something went wrong!" });
});

// Initialize WebSocket service BEFORE adding upgrade listener
cameraViewSyncService.initialize(server);

// Start server and test database connection
server.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`WebSocket server running at ws://localhost:${PORT}/ws/camera-sync`);
  console.log(`CORS enabled for all origins`);
  await testConnection();
});
