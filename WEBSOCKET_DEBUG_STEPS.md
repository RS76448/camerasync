# WebSocket Sync Debugging - Step by Step 🔍

## ✅ Enhanced Logging Added

I've added **comprehensive debug logging** throughout the entire WebSocket sync flow. This will help us identify exactly where messages are getting lost.

---

## 🧪 **Testing Steps**

### **Step 1: Open Two Browser Windows**

1. **Window 1 (Sender):** Open patrol view → `http://localhost:5173/patrol-view/1`
2. **Window 2 (Receiver):** Open **same** patrol → `http://localhost:5173/patrol-view/1`

### **Step 2: Open Console in BOTH Windows**

Press `F12` in each window and go to Console tab

### **Step 3: Check Initial Connection Logs**

**Both windows should show:**

```
✅ Connecting to camera sync WebSocket: wss://...
✅ Camera sync WebSocket connected successfully!
✅ Connected with client ID: client_xxxxx_abc123

🔄 Camera X Sync Status: {
  enableSync: true,
  isConnected: true,
  isSyncing: true,
  patrol: true,
  hasLiveSource: true
}

🎯 Subscribing to camera X view updates
Subscribed to camera X
✅ Successfully subscribed to camera X
```

**If you see:**
```
⏸️ Sync subscription skipped for camera X: { enableSync: false, ... }
```
→ **Sync is disabled!** Check why `enableSync` is false.

---

### **Step 4: Move Camera in Window 1 (Sender)**

Drag or rotate the camera view

**Window 1 Console should show:**

```
📤 Local view changed for camera X, scheduling send: {yaw: 45.2, pitch: 10.5, fov: 75}
📡 Sending view update for camera X: {yaw: 45.2, pitch: 10.5, fov: 75}
✅ View update sent for camera X
```

**If you DON'T see these logs:**
- Check if `enableSync` is true
- Check if WebSocket is connected
- Check if you're viewing a **live stream** (not MP4)

---

### **Step 5: Check Backend Logs**

**Backend terminal should show:**

```
Client client_xxxxx subscribed to camera X
View update for camera X: {yaw: 45.2, pitch: 10.5, fov: 75}
Broadcasted to 1 clients for camera X
```

**If you see:**
```
Broadcasted to 0 clients for camera X
```
→ **Window 2 is not subscribed!** Check Window 2 connection.

---

### **Step 6: Check Window 2 (Receiver) Logs**

**Window 2 Console should show:**

```
📥 WebSocket message received: view_update { type: "view_update", cameraId: X, view: {...}, updatedBy: "client_xxxxx" }
📡 View update for camera X: {yaw: 45.2, pitch: 10.5, fov: 75} from: client_xxxxx
🔔 Notifying listeners for camera X: { listenersCount: 1, hasListeners: true, view: {...} }
📞 Calling listener callback with view: {yaw: 45.2, pitch: 10.5, fov: 75}
📨 handleRemoteViewUpdate called for camera X: { view: {...}, updatedBy: "client_xxxxx", myClientId: "client_yyyyy" }
✨ Applying remote view update for camera X: {yaw: 45.2, pitch: 10.5, fov: 75}
🎨 View state updated: { from: {yaw: 0, pitch: 0, fov: 75}, to: {yaw: 45.2, pitch: 10.5, fov: 75} }
✅ Listener callback completed successfully
🔓 Remote update flag cleared
```

**If the camera STILL doesn't move after these logs:**
→ The view state is updating but the **renderer isn't responding to view changes**

---

## 🐛 **Common Issues & What Each Log Means**

### **Issue 1: No WebSocket Connection**

**Symptom:**
```
❌ WebSocket connection error:
```

**Fix:**
1. Verify backend is running: `http://localhost:5000/api/health`
2. Check ngrok tunnel is active (if using ngrok)
3. Verify `axiosConfig.js` has correct hostname

---

### **Issue 2: Sync Disabled**

**Symptom:**
```
⏸️ Sync subscription skipped for camera X: { enableSync: false, ... }
```

**Check Why:**
- `enableSync: false` → `props.enableSync` is explicitly false
- `cameraId: null/undefined` → Camera ID not provided
- `isConnected: false` → WebSocket not connected
- `hasLiveSource: false` → Not a live stream (might be MP4)

**Fix:**
- Check Camera360 props in Camera360Wrapper
- Verify camera object has valid `id`
- Ensure using live stream, not VOD

---

### **Issue 3: Messages Sent But Not Received**

**Symptom:**
- Window 1: `✅ View update sent`
- Backend: `Broadcasted to 1 clients`
- Window 2: **No logs**

**Fix:**
1. Check WebSocket connection in Window 2
2. Verify Window 2 subscribed to same camera ID
3. Check browser console for WebSocket errors
4. Try refreshing Window 2

---

### **Issue 4: Messages Received But Not Applied**

**Symptom:**
- Window 2: `📥 WebSocket message received`
- Window 2: `🎨 View state updated`
- But camera doesn't move

**Root Cause:** Renderer not responding to view state changes

**Possible Fixes:**

#### **A. Check if view is being used in renderer**

Look for this in Camera360.jsx around line 390-434:

```javascript
<SingleView
  video={videoRef.current}
  view={view}  // ⬅️ This should be the reactive view state
  // ...
/>
```

#### **B. Verify usePanZoom hook is working**

The `view` object should be from `usePanZoom`:

```javascript
const { view, setView, bind } = usePanZoom({
  yaw: props.initialView?.yaw ?? 0,
  pitch: props.initialView?.pitch ?? 0,
  fov: props.initialView?.fov ?? 110,
});
```

#### **C. Check if renderer re-renders on view change**

Add this log in Camera360.jsx:

```javascript
useEffect(() => {
  console.log('🎬 View changed, renderer should update:', view);
}, [view]);
```

---

### **Issue 5: Only Sending, Not Receiving (or vice versa)**

**Symptom:**
- One window sends but doesn't receive
- Or receives but doesn't send

**Check:**
1. Both windows must have `enableSync: true`
2. Both must be connected to WebSocket
3. Both must be subscribed to **same camera ID**
4. Both must be viewing **live streams**

---

## 🎯 **Expected Full Flow**

### **Window 1 (Sender) Moves Camera:**

```
📤 Local view changed for camera 7, scheduling send
📡 Sending view update for camera 7: {yaw: 45, pitch: 10, fov: 75}
✅ View update sent for camera 7
```

### **Backend:**

```
View update for camera 7: {yaw: 45, pitch: 10, fov: 75}
Broadcasted to 1 clients for camera 7
```

### **Window 2 (Receiver) Gets Update:**

```
📥 WebSocket message received: view_update
📡 View update for camera 7: {yaw: 45, pitch: 10, fov: 75}
🔔 Notifying listeners for camera 7: { listenersCount: 1 }
📞 Calling listener callback with view
📨 handleRemoteViewUpdate called for camera 7
✨ Applying remote view update for camera 7
🎨 View state updated: from {0,0,75} to {45,10,75}
✅ Listener callback completed successfully
```

### **Window 2 Camera Moves!** 🎉

---

## 📋 **Debugging Checklist**

Use this to identify exactly where the flow breaks:

### **Connection Phase:**
- [ ] Window 1: WebSocket connected?
- [ ] Window 2: WebSocket connected?
- [ ] Backend: Shows 2 clients connected?

### **Subscription Phase:**
- [ ] Window 1: Subscribed to camera X?
- [ ] Window 2: Subscribed to camera X?
- [ ] Same camera ID in both windows?

### **Sending Phase:**
- [ ] Window 1: Local view changes logged?
- [ ] Window 1: "Sending view update" logged?
- [ ] Backend: "View update for camera" logged?
- [ ] Backend: "Broadcasted to N clients" (N > 0)?

### **Receiving Phase:**
- [ ] Window 2: "WebSocket message received" logged?
- [ ] Window 2: "View update for camera" logged?
- [ ] Window 2: "Notifying listeners" with listenersCount > 0?
- [ ] Window 2: "Calling listener callback" logged?
- [ ] Window 2: "handleRemoteViewUpdate called" logged?
- [ ] Window 2: "Applying remote view update" logged?
- [ ] Window 2: "View state updated" logged?

### **Rendering Phase:**
- [ ] Window 2: Camera actually moves?

**If NO on any checkbox above:**
→ That's where the issue is! Share those logs with me.

---

## 🔧 **Quick Fixes**

### **If enableSync is false:**
```javascript
// Check Camera360Wrapper props
<Camera360Wrapper
  camera={camearaData}  // Must have 'id' property
  patrol={true}         // OK now (we fixed this)
  // Don't pass enableSync={false}
/>
```

### **If camera ID is undefined:**
```javascript
// In PatrolView.jsx, check cameraData:
console.log('Camera data:', camearaData);
// Should have: { id: 7, streamname: "...", ... }
```

### **If not a live stream:**
```javascript
// Check Camera360 source prop
console.log('Camera source:', props.source);
// Should have: { live: { type: "webrtc", url: "..." } }
// NOT: { vod: { type: "mp4", ... } }
```

---

## 📊 **Share These Logs With Me**

If sync still doesn't work, copy and share:

1. **Window 1 Console** (all logs when you move camera)
2. **Window 2 Console** (all logs when camera should move)
3. **Backend Terminal** (logs showing broadcasts)

This will tell us exactly where the message is getting lost!

---

**Last Updated:** November 5, 2025
**Status:** 🔍 Debug Logging Enabled - Ready for Testing

