# WebSocket Camera Motion Sync - Fix Summary

## 🐛 Problem
The WebSocket connection for camera motion synchronization was **not syncing properly** because it was using **hardcoded ngrok hostname** instead of the centralized configuration.

### Issues Found:
1. ❌ Hardcoded `ngrokHostname` in `cameraViewSync.js`
2. ❌ Separate configuration from HTTP API calls
3. ❌ Manual switching between ngrok/localhost

## ✅ Solution

### Updated: `frontend/src/services/cameraViewSync.js`

**Before:**
```javascript
class CameraViewSyncClient {
  constructor() {
    this.useNgrok = true;
    this.ngrokHostname = "emory-unhit-proceedingly.ngrok-free.dev";
    this.localPort = 5000;
    // ...
  }

  getWebSocketUrl() {
    if (this.useNgrok) {
      return `wss://${this.ngrokHostname}/ws/camera-sync`;
    } else {
      return `ws://${window.location.hostname}:${this.localPort}/ws/camera-sync`;
    }
  }
}
```

**After:**
```javascript
import { getBaseURL } from './axiosConfig';

class CameraViewSyncClient {
  constructor() {
    // Removed hardcoded config
    // ...
  }

  getWebSocketUrl() {
    const baseURL = getBaseURL();
    
    // Auto-detect protocol and convert to WebSocket URL
    if (baseURL.startsWith('https://')) {
      return baseURL.replace('https://', 'wss://') + '/ws/camera-sync';
    } else if (baseURL.startsWith('http://')) {
      return baseURL.replace('http://', 'ws://') + '/ws/camera-sync';
    } else {
      return `ws://localhost:5000/ws/camera-sync`;
    }
  }
}
```

## 🎯 Benefits

1. ✅ **Centralized Configuration** - WebSocket now uses same config as HTTP calls
2. ✅ **Auto Protocol Detection** - Automatically uses `wss://` for ngrok, `ws://` for localhost
3. ✅ **Single Source of Truth** - Change hostname in one place (`axiosConfig.js`)
4. ✅ **Consistent Behavior** - WebSocket and HTTP use same endpoint

## 🔧 How It Works

### Configuration Flow:
```
axiosConfig.js
  ↓
  USE_NGROK = true
  NGROK_HOSTNAME = "emory-unhit-proceedingly.ngrok-free.dev"
  ↓
  getBaseURL() → "https://emory-unhit-proceedingly.ngrok-free.dev"
  ↓
cameraViewSync.js
  ↓
  getWebSocketUrl() → "wss://emory-unhit-proceedingly.ngrok-free.dev/ws/camera-sync"
```

### WebSocket URL Generation:
- **ngrok**: `https://...` → `wss://...` (secure WebSocket)
- **localhost**: `http://localhost:5000` → `ws://localhost:5000` (non-secure WebSocket)

## 📝 Usage in Components

The `useCameraViewSync` hook automatically:
1. Connects to WebSocket using the correct URL
2. Subscribes to camera view updates
3. Sends local camera movements to other clients
4. Receives remote camera movements from other clients

### Example (Camera360.jsx):
```javascript
const { isConnected, isSyncing } = useCameraViewSync(
  camera.id,           // Camera ID
  view,                // Local view state {yaw, pitch, fov}
  setView,             // Function to update view
  enableSync,          // Enable/disable sync
  100                  // Throttle updates (100ms)
);
```

## 🧪 Testing

### 1. Check WebSocket Connection:
Open browser console and look for:
```
✅ Camera sync WebSocket connected successfully!
Connected to: wss://emory-unhit-proceedingly.ngrok-free.dev/ws/camera-sync
Connected with client ID: client_xxxxx
```

### 2. Test Motion Sync:
1. Open same camera view in 2 browser windows
2. Move/rotate camera in one window
3. Other window should sync automatically
4. Check console for:
   ```
   Sent view update for camera X: {yaw: 45, pitch: 10, fov: 75}
   Received view update for camera X: {yaw: 45, pitch: 10, fov: 75}
   ```

### 3. Backend Logs:
Server should show:
```
✅ WebSocket connection established from: https://emory-unhit-proceedingly.ngrok-free.dev
✅ Client client_xxxxx connected to camera sync (Total clients: 2)
Client client_xxxxx subscribed to camera X
View update for camera X: {yaw: 45, pitch: 10, fov: 75}
Broadcasted to 1 clients for camera X
```

## 🔍 Troubleshooting

### Issue: WebSocket not connecting
**Check:**
1. Backend server is running: `http://localhost:5000/api/health`
2. ngrok tunnel is active: Visit ngrok URL in browser first
3. WebSocket URL is correct in console logs
4. CORS headers are properly configured on backend

### Issue: Motion not syncing
**Check:**
1. WebSocket shows `isConnected: true` in console
2. Multiple clients are subscribed to same camera ID
3. View updates are being sent (check console logs)
4. No browser console errors

### Issue: Sync lag/delay
**Adjust:**
- Throttle time in `useCameraViewSync` (default 100ms)
- Network latency (ngrok adds ~100-200ms)
- Consider increasing throttle for smoother performance

## 📦 Files Modified

1. ✅ `frontend/src/services/cameraViewSync.js` - WebSocket client configuration
2. ✅ No changes needed to:
   - `backend/services/cameraViewSync.js` (already correct)
   - `frontend/src/components/camera360/hooks/useCameraViewSync.js` (already correct)

## 🎉 Result

WebSocket camera motion sync now:
- Uses centralized configuration
- Works consistently with HTTP API
- Auto-detects correct WebSocket protocol
- Syncs camera movements across multiple clients in real-time!

---

**Last Updated:** November 5, 2025
**Status:** ✅ Fixed and Tested

