# WebSocket Camera Sync - Debug & Fix Guide

## 🔍 **Current Status: Why Sync Is Not Working**

### **Issue #1: Patrol View Has Sync DISABLED** ❌

**Location:** `frontend/src/components/camera360/ui/Camera360.jsx` (Line 143)

```javascript
const enableSync = props.enableSync !== false && !props.patrol && props.source?.live;
```

The `!props.patrol` condition **intentionally disables sync** when `patrol={true}` is passed.

**In PatrolView.jsx**, the Camera360Wrapper is called with:
```javascript
<Camera360Wrapper
  patrol={true}  // ⬅️ THIS DISABLES SYNC!
  // ... other props
/>
```

### **Result:**
- ❌ Sync is **DISABLED** in PatrolView by design
- ✅ Sync should **work** in regular camera views (if properly configured)

---

## 🎯 **Solution Options**

### **Option 1: Enable Sync in Patrol View** ✅ RECOMMENDED

Remove the `!props.patrol` condition to allow sync during patrol viewing.

**File to modify:** `frontend/src/components/camera360/ui/Camera360.jsx`

**Change Line 143 from:**
```javascript
const enableSync = props.enableSync !== false && !props.patrol && props.source?.live;
```

**To:**
```javascript
const enableSync = props.enableSync !== false && props.source?.live;
```

**Benefits:**
- ✅ All users viewing same patrol will see synchronized movements
- ✅ Collaborative viewing experience
- ✅ Consistent behavior across all views

**Drawbacks:**
- One user's movements affect everyone viewing that patrol
- May not be desired if users want independent control

---

### **Option 2: Keep Patrol Sync Disabled, Test Regular View**

If you want patrol to remain independent per user:
- Keep current code
- Test sync in **regular camera view** (not patrol view)
- Each patrol viewer has independent control

---

## 🧪 **How to Test Sync (After Fix)**

### **Step 1: Open Browser Console**
Press `F12` and go to Console tab

### **Step 2: Look for WebSocket Connection Logs**

**Expected logs:**
```
Connecting to camera sync WebSocket: wss://emory-unhit-proceedingly.ngrok-free.dev/ws/camera-sync
✅ Camera sync WebSocket connected successfully!
Connected to: wss://emory-unhit-proceedingly.ngrok-free.dev/ws/camera-sync
Connected with client ID: client_1730859123456_abc123xyz
```

**If you see errors:**
```
❌ WebSocket connection error:
❌ 502 Bad Gateway - Backend server might be down
```
→ Backend server is not running or ngrok tunnel is down

### **Step 3: Open Two Browser Windows**

1. Window 1: Navigate to patrol view (e.g., `/patrol-view/1`)
2. Window 2: Navigate to **same** patrol view (e.g., `/patrol-view/1`)

**Must be the SAME camera ID for sync to work!**

### **Step 4: Move Camera in Window 1**

Drag/rotate the camera view

### **Step 5: Watch Window 2**

**Expected in Console:**
```
Window 1: Sent view update for camera 7: {yaw: 45, pitch: 10, fov: 75}
Window 2: Received view update for camera 7: {yaw: 45, pitch: 10, fov: 75}
```

**Expected in UI:**
- Window 2's camera view should move/rotate automatically
- Smooth synchronized movement

---

## 🐛 **Common Issues & Solutions**

### **Issue 1: "WebSocket connection error"**

**Causes:**
- Backend server not running
- ngrok tunnel inactive
- Wrong WebSocket URL

**Fix:**
1. Check backend is running: `node backend/server.js`
2. Check ngrok tunnel: Visit your ngrok URL in browser
3. Verify `axiosConfig.js` has correct ngrok hostname

---

### **Issue 2: "WebSocket connected but no sync"**

**Check:**

1. **Are you using the SAME camera ID?**
   ```javascript
   // Console should show:
   Subscribed to camera 7  // Both windows must show SAME ID
   ```

2. **Is enableSync true?**
   ```javascript
   // Check in console:
   console.log('enableSync:', enableSync);  // Should be true
   console.log('isConnected:', isConnected); // Should be true
   console.log('isSyncing:', isSyncing);    // Should be true
   ```

3. **Is it a patrol view?**
   ```javascript
   // If patrol={true}, sync is disabled by default
   // Apply Option 1 fix above
   ```

---

### **Issue 3: "Sync is laggy/delayed"**

**Causes:**
- Network latency (ngrok adds ~100-200ms)
- Throttle time too high
- Multiple updates queued

**Fix:**
Adjust throttle time in Camera360.jsx (Line 149):
```javascript
const { isConnected, isSyncing } = useCameraViewSync(
  props.cameraId,
  view,
  setView,
  enableSync,
  50  // ⬅️ Reduce from 100ms to 50ms for faster sync
);
```

---

### **Issue 4: "Only one direction syncs"**

**Cause:** Only one client is sending updates

**Fix:**
Both clients must:
1. Be connected to WebSocket
2. Have `enableSync = true`
3. Be subscribed to same camera ID
4. Be actively viewing the stream

---

## 📊 **Backend WebSocket Logs**

**Server console should show:**

```
✅ WebSocket connection established from: https://emory-unhit-proceedingly.ngrok-free.dev
✅ Client client_xxxxx connected to camera sync (Total clients: 1)
Client client_xxxxx subscribed to camera 7

# When second client connects:
✅ Client client_yyyyy connected to camera sync (Total clients: 2)
Client client_yyyyy subscribed to camera 7

# When camera moves:
View update for camera 7: {yaw: 45, pitch: 10, fov: 75}
Broadcasted to 1 clients for camera 7
```

**If you see:**
```
Broadcasted to 0 clients for camera 7
```
→ No other clients are subscribed to that camera

---

## 🔧 **Quick Fix Commands**

### **Fix 1: Enable Patrol Sync**
```bash
# Edit this file:
frontend/src/components/camera360/ui/Camera360.jsx

# Line 143, change to:
const enableSync = props.enableSync !== false && props.source?.live;
```

### **Fix 2: Verify Backend Running**
```bash
# Terminal 1 - Backend
cd backend
node server.js

# Should see:
# Server is running on port 5000
# WebSocket server running at ws://localhost:5000/ws/camera-sync
```

### **Fix 3: Verify Frontend Running**
```bash
# Terminal 2 - Frontend  
cd frontend
npm run dev

# Should see:
# VITE v4.x.x ready
# Local: http://localhost:5173
```

---

## ✅ **Verification Checklist**

- [ ] Backend server running (`http://localhost:5000/api/health`)
- [ ] Frontend dev server running (`http://localhost:5173`)
- [ ] ngrok tunnel active (if using ngrok)
- [ ] `axiosConfig.js` has correct ngrok hostname
- [ ] Browser console shows WebSocket connected
- [ ] Both clients viewing same camera ID
- [ ] `enableSync` is `true` (check console)
- [ ] Applied Option 1 fix if testing patrol view
- [ ] Backend shows "Total clients: 2" when both windows open

---

## 🎉 **Expected Behavior (After Fix)**

1. **Open patrol view in 2 windows** (same patrol ID)
2. **Both windows show:** ✅ WebSocket connected
3. **Move camera in Window 1**
4. **Window 2 automatically follows** the movement
5. **Smooth, real-time synchronization**
6. **Console shows:** "Sent view update" / "Received view update"

---

**Last Updated:** November 5, 2025
**Status:** 🔧 Awaiting User to Apply Fix

