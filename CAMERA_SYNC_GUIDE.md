# Camera View Synchronization Guide

## Overview
This feature enables real-time synchronization of camera rotation, pan, tilt, and zoom across all connected clients. When one user rotates or adjusts the view of a camera, all other users viewing the same camera will see the changes in real-time.

## How It Works

### Architecture
1. **WebSocket Server (Backend)**: Manages connections and broadcasts view updates to all subscribed clients
2. **WebSocket Client (Frontend)**: Connects to the server and sends/receives view updates
3. **React Hook**: Integrates synchronization into the Camera360 component seamlessly

### Technology Stack
- **Backend**: Node.js with `ws` (WebSocket library)
- **Frontend**: React with custom hooks
- **Protocol**: WebSocket for real-time bidirectional communication

## Features

✅ **Real-time Synchronization**: Camera rotations sync instantly across all clients
✅ **Per-Camera Subscription**: Each camera stream has independent view state
✅ **Automatic Reconnection**: Client automatically reconnects if connection drops
✅ **Throttled Updates**: Updates are throttled (100ms) to reduce network traffic
✅ **Visual Feedback**: "Synced" indicator shows when synchronization is active
✅ **Smart Filtering**: Prevents feedback loops by ignoring self-sent updates

## Testing the Feature

### Prerequisites
1. Backend server running on port 5000
2. Frontend development server running
3. At least 2 browser windows/tabs or 2 different devices on the same network

### Step-by-Step Testing

#### 1. Start the Backend Server
```bash
cd backend
npm start
```

You should see:
```
Server is running on port 5000
WebSocket server running at ws://localhost:5000/ws/camera-sync
Camera View Sync WebSocket Server initialized
```

#### 2. Start the Frontend
```bash
cd frontend
npm run dev
```

#### 3. Open Multiple Browser Windows
- Open the application in 2 or more browser windows
- Navigate to a camera view that has a live stream
- Make sure you're viewing the **same camera** in both windows

#### 4. Test Synchronization
In one window:
- **Rotate the camera** by dragging on the view
- **Pan/Tilt** using the PTZ controls (if available)
- **Zoom** in/out using mouse wheel or controls
- Change the view using preset buttons (Front, Back, Left, Right)

Observe:
- The second window should update **automatically** to match the view
- You should see a green "Synced" indicator when hovering over the camera
- Updates should appear within 100-200ms

#### 5. Test Multiple Cameras
- Open different cameras in different windows
- Each camera should maintain its own independent view state
- Rotating camera A should not affect camera B

### Browser DevTools Testing

#### Backend Console
Watch for these logs:
```
Client client_1730000000000_abc123 connected to camera sync
Client client_1730000000000_abc123 subscribed to camera camera_1
View update for camera camera_1: { yaw: 45, pitch: -10, fov: 75 }
Broadcasted to 2 clients for camera camera_1
```

#### Frontend Console
Watch for these logs:
```
Connecting to camera sync WebSocket: ws://localhost:5000/ws/camera-sync
Camera sync WebSocket connected
Connected with client ID: client_1730000000000_abc123
Subscribed to camera camera_1
Sent view update for camera camera_1: {yaw: 45, pitch: -10, fov: 75}
Received view update for camera camera_1: {yaw: 45, pitch: -10, fov: 75}
```

## Configuration Options

### Disable Synchronization
To disable sync for a specific camera:
```jsx
<Camera360Wrapper
  camera={camera}
  enableSync={false}  // Disable synchronization
  // ... other props
/>
```

### Adjust Throttle Time
Modify the throttle time in Camera360.jsx:
```javascript
const { isConnected, isSyncing } = useCameraViewSync(
  props.cameraId,
  view,
  setView,
  enableSync,
  50  // Change from 100ms to 50ms for faster updates (more network traffic)
);
```

### Change WebSocket URL
Modify the URL in `frontend/src/services/cameraViewSync.js`:
```javascript
connect(url = `ws://${window.location.hostname}:5000/ws/camera-sync`) {
  // Change to custom URL if backend is on different server
}
```

## API Reference

### WebSocket Messages

#### Client → Server

**Subscribe to Camera**
```json
{
  "type": "subscribe",
  "cameraId": "camera_123"
}
```

**Update View**
```json
{
  "type": "view_update",
  "cameraId": "camera_123",
  "view": {
    "yaw": 45,
    "pitch": -10,
    "fov": 75
  }
}
```

**Request Current State**
```json
{
  "type": "request_state",
  "cameraId": "camera_123"
}
```

**Unsubscribe**
```json
{
  "type": "unsubscribe",
  "cameraId": "camera_123"
}
```

#### Server → Client

**Connection Confirmed**
```json
{
  "type": "connected",
  "clientId": "client_1730000000000_abc123",
  "message": "Connected to camera view sync service"
}
```

**View Update**
```json
{
  "type": "view_update",
  "cameraId": "camera_123",
  "view": {
    "yaw": 45,
    "pitch": -10,
    "fov": 75
  },
  "updatedBy": "client_1730000000000_xyz456"
}
```

**Current State**
```json
{
  "type": "view_state",
  "cameraId": "camera_123",
  "view": {
    "yaw": 0,
    "pitch": 0,
    "fov": 75,
    "timestamp": 1730000000000,
    "updatedBy": "client_1730000000000_xyz456"
  }
}
```

## Troubleshooting

### Sync Not Working

**Issue**: Changes don't sync across windows

**Solutions**:
1. Check if WebSocket server is running (backend console logs)
2. Check if both windows are connected (look for "Synced" indicator)
3. Verify you're viewing the **same camera** (same `cameraId`)
4. Check browser console for WebSocket errors
5. Ensure firewall isn't blocking WebSocket connections

### Connection Drops

**Issue**: WebSocket keeps disconnecting

**Solutions**:
1. Check if backend server is stable
2. Look for network issues
3. Check browser console for errors
4. Verify the WebSocket URL is correct
5. Try disabling browser extensions that may interfere

### Delayed Updates

**Issue**: Updates are slow or laggy

**Solutions**:
1. Reduce throttle time (default: 100ms)
2. Check network latency
3. Ensure backend server isn't overloaded
4. Check if multiple heavy operations are running

### View States Conflict

**Issue**: View jumps back and forth

**Solutions**:
1. This usually indicates a feedback loop
2. Check that `updatedBy` filtering is working correctly
3. Verify `isUpdatingFromRemote` flag is functioning
4. Increase throttle time to reduce conflicts

## Performance Considerations

- **Throttling**: Updates are throttled to 100ms by default to balance responsiveness and network usage
- **Selective Broadcasting**: Server only sends updates to clients subscribed to that specific camera
- **Efficient Serialization**: Only essential view data (yaw, pitch, fov) is transmitted
- **Reconnection Strategy**: Exponential backoff prevents server overload during network issues

## Future Enhancements

Potential improvements:
- [ ] Persistent view state in database
- [ ] Role-based control (only certain users can control)
- [ ] View history/playback
- [ ] Multi-user cursor indicators
- [ ] Collaborative annotations
- [ ] Permission management (read-only vs control)

## Files Modified/Created

### Backend
- ✅ `backend/services/cameraViewSync.js` - WebSocket service
- ✅ `backend/server.js` - WebSocket server initialization
- ✅ `backend/package.json` - Added `ws` dependency

### Frontend
- ✅ `frontend/src/services/cameraViewSync.js` - WebSocket client
- ✅ `frontend/src/components/camera360/hooks/useCameraViewSync.js` - React hook
- ✅ `frontend/src/components/camera360/ui/Camera360.jsx` - Integration

## Support

For issues or questions:
1. Check console logs (both frontend and backend)
2. Review this guide
3. Test with the provided testing steps
4. Contact development team

---

**Last Updated**: November 4, 2025
**Version**: 1.0.0

