# 🔍 Camera Sync Debugging Guide

## Overview
This guide explains how to use the debug console logs to identify exactly why camera sync is working intermittently.

---

## 🎯 **How to Debug**

### **Step 1: Open Two Browser Windows**

1. **Window 1:** Open your app with Browser Console (F12)
2. **Window 2:** Open the same app in a different window/tab with Console (F12)
3. **Backend Terminal:** Have your backend server terminal visible

Both windows should navigate to the **same patrol view** (same camera ID).

---

### **Step 2: What to Look For**

## 📊 **Debug Log Categories**

All debug logs are tagged with emoji prefixes for easy filtering:

### Frontend Client Logs (`frontend/src/services/cameraViewSync.js`)

| Emoji | Tag | Meaning |
|-------|-----|---------|
| 🔌 | `[SYNC-DEBUG]` | Connection attempt started |
| 🚀 | `[SYNC-DEBUG]` | Creating WebSocket |
| ✅ | `[SYNC-DEBUG]` | WebSocket opened successfully |
| ❌ | `[SYNC-DEBUG]` | WebSocket closed/error |
| 🔄 | `[SYNC-DEBUG]` | Reconnection scheduled |
| 🛑 | `[SYNC-DEBUG]` | Max reconnect attempts reached |
| 📥 | `[SYNC-DEBUG]` | Message received from server |
| 📤 | `[SYNC-DEBUG]` | Sending message to server |
| ❌ | `[SYNC-DEBUG]` | Message DROPPED (WS not open) |
| 📝 | `[SYNC-DEBUG]` | Subscription to camera |

### React Hook Logs (`frontend/src/components/camera360/hooks/useCameraViewSync.js`)

| Emoji | Tag | Meaning |
|-------|-----|---------|
| 🎣 | `[HOOK-DEBUG]` | React useEffect triggered |
| 🔌 | `[HOOK-DEBUG]` | Starting connection |
| ⏭️ | `[HOOK-DEBUG]` | Skipping (conditions not met) |
| 📨 | `[HOOK-DEBUG]` | Remote view update received |
| 🔒 | `[HOOK-DEBUG]` | Remote update flag SET |
| 🔓 | `[HOOK-DEBUG]` | Remote update flag CLEARED |
| 📤 | `[HOOK-DEBUG]` | Local view changed, scheduling send |
| 🚫 | `[HOOK-DEBUG]` | Send BLOCKED (updating from remote) |
| ⏱️ | `[HOOK-DEBUG]` | Throttle timer activity |

### Backend Server Logs (`backend/services/cameraViewSync.js`)

| Emoji | Tag | Meaning |
|-------|-----|---------|
| ✅ | `[SERVER-DEBUG]` | Client connected |
| 🔌 | `[SERVER-DEBUG]` | Client disconnected |
| 📥 | `[SERVER-DEBUG]` | Message received from client |
| 📤 | `[SERVER-DEBUG]` | Sending message to client |
| 📡 | `[SERVER-DEBUG]` | Broadcasting to subscribers |
| ✅ | `[SERVER-DEBUG]` | Client subscribed |
| ❌ | `[SERVER-DEBUG]` | Error/warning |

---

## 🐛 **Common Issues & How to Identify**

### **Issue #1: Max Reconnect Attempts Reached**

**Symptoms in Console:**
```
🔄 [SYNC-DEBUG] Scheduling reconnection attempt 5/5 in 32000ms
🛑 [SYNC-DEBUG] MAX RECONNECTION ATTEMPTS REACHED!
  message: 'SYNC WILL NOT WORK UNTIL PAGE REFRESH!'
```

**What it means:**
- WebSocket disconnected and failed to reconnect 5 times
- Sync is now completely dead until page refresh

**Solution:**
- Check if backend server is running
- Check if network is stable
- Increase `maxReconnectAttempts` in `cameraViewSync.js` (line 9)

---

### **Issue #2: Messages Dropped (WebSocket Not Ready)**

**Symptoms in Console:**
```
📝 [SYNC-DEBUG] subscribeToCameraView called for camera 7
  wsState: 0
  wsStateText: 'CONNECTING'
  
❌ [SYNC-DEBUG] MESSAGE DROPPED! WebSocket not open
  messageType: 'subscribe'
  cameraId: 7
  message: 'THIS MESSAGE WILL BE LOST!'
```

**What it means:**
- Component tried to subscribe before WebSocket finished connecting
- Subscription was lost - you won't receive updates
- This is a **RACE CONDITION**

**Why it happens:**
- React component mounted while WebSocket was still connecting
- `isConnecting` flag returned early, but subscription happened too fast

**Solution:**
- Need to implement message queue for pending messages
- Or delay subscription until connection is fully established

---

### **Issue #3: Race Condition During Connection**

**Symptoms in Console:**
```
🔌 [SYNC-DEBUG] connect() called
  isConnecting: false
  
⚠️ [SYNC-DEBUG] Connection attempt already in progress - RETURNING EARLY (POTENTIAL RACE CONDITION!)
```

**What it means:**
- Second component tried to connect while first connection was in progress
- Second component got a resolved promise but may not be properly subscribed

---

### **Issue #4: Client ID Not Set Yet**

**Symptoms in Console:**
```
📨 [HOOK-DEBUG] handleRemoteViewUpdate called for camera 7
  updatedBy: 'client_1234_abc'
  myClientId: null
  isFromSelf: false
```

**What it means:**
- Received update before client ID was assigned
- Can't filter own updates properly
- May cause feedback loops

**How to verify:**
Look for this BEFORE any view updates:
```
✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: client_1234_abc
```

---

### **Issue #5: Remote Update Flag Timing**

**Symptoms in Console:**
```
🔒 [HOOK-DEBUG] Remote update flag SET (will block local sends for 50ms)
📤 [HOOK-DEBUG] Local view changed for camera 7
🚫 [HOOK-DEBUG] BLOCKED - Not sending update (currently updating from remote)
```

**What it means:**
- Good! This is working correctly
- Prevents feedback loops

**BUT if you see:**
```
🔒 [HOOK-DEBUG] Remote update flag SET
📨 [HOOK-DEBUG] handleRemoteViewUpdate called (within 50ms)
⏭️ [HOOK-DEBUG] Skipping update - came from this client
```

**This means:**
- Two remote updates arrived within 50ms
- Second one was blocked due to flag still being set
- **Updates were LOST**

---

### **Issue #6: No Subscribers on Server**

**Symptoms in Backend Console:**
```
📡 [SERVER-DEBUG] Broadcasting to camera 7 subscribers
📊 [SERVER-DEBUG] Broadcast complete for camera 7:
  sent: 0
  skipped: 1
  notReady: 0
  total: 2
  
⚠️ [SERVER-DEBUG] WARNING: No messages sent but 2 clients subscribed!
```

**What it means:**
- Clients think they're subscribed
- Server doesn't have them as subscribers
- **Subscription was lost** (likely Issue #2)

---

### **Issue #7: WebSocket State Mismatch**

**Symptoms in Console:**
```
📤 [SYNC-DEBUG] Sending message:
  wsState: 'OPEN'
  
❌ [SERVER-DEBUG] Client client_xxx WebSocket not ready (state: 2)
```

**What it means:**
- Client thinks connection is OPEN
- Server sees connection as CLOSING (state 2)
- Messages are being sent but not received

---

### **Issue #8: Wrong Camera ID**

**Symptoms in Console:**
```
Window 1:
✅ [HOOK-DEBUG] Subscribed to camera 7

Window 2:
✅ [HOOK-DEBUG] Subscribed to camera 12
```

**What it means:**
- Different cameras!
- Sync will never work between these windows

---

### **Issue #9: Subscription After Reconnect**

**Symptoms in Console:**
```
❌ [SYNC-DEBUG] WebSocket CLOSED
🔄 [SYNC-DEBUG] Scheduling reconnection attempt 1/5
✅ [SYNC-DEBUG] WebSocket OPENED successfully!

[NO SUBSCRIPTION MESSAGES AFTER THIS]
```

**What it means:**
- WebSocket reconnected successfully
- BUT components didn't re-subscribe
- Server has no subscribers for this client
- **Sync appears working locally but isn't**

---

## ✅ **Expected Healthy Flow**

### **1. Initial Connection (Both Windows)**

```
Window 1 Console:
🔌 [SYNC-DEBUG] connect() called
🚀 [SYNC-DEBUG] Creating new WebSocket connection
✅ [SYNC-DEBUG] WebSocket OPENED successfully!
✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: client_1234_abc

Window 2 Console:
🔌 [SYNC-DEBUG] connect() called
🚀 [SYNC-DEBUG] Creating new WebSocket connection
✅ [SYNC-DEBUG] WebSocket OPENED successfully!
✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: client_5678_xyz

Backend Console:
✅ [SERVER-DEBUG] WebSocket connection established
  clientId: client_1234_abc
  totalClients: 1
  
✅ [SERVER-DEBUG] WebSocket connection established
  clientId: client_5678_xyz
  totalClients: 2
```

### **2. Subscription (Both Windows)**

```
Window 1 Console:
📝 [SYNC-DEBUG] subscribeToCameraView called for camera 7
  wsState: 1
  wsStateText: 'OPEN'
📤 [SYNC-DEBUG] Sending message: { type: 'subscribe' }
📤 [SYNC-DEBUG] Subscribe message sent: SUCCESS

Window 2 Console:
📝 [SYNC-DEBUG] subscribeToCameraView called for camera 7
  wsState: 1
  wsStateText: 'OPEN'
📤 [SYNC-DEBUG] Sending message: { type: 'subscribe' }
📤 [SYNC-DEBUG] Subscribe message sent: SUCCESS

Backend Console:
✅ [SERVER-DEBUG] Client client_1234_abc subscribed to camera 7
  totalSubscribers: 1
  
✅ [SERVER-DEBUG] Client client_5678_xyz subscribed to camera 7
  totalSubscribers: 2
```

### **3. View Update (Move camera in Window 1)**

```
Window 1 Console:
📤 [HOOK-DEBUG] Local view changed for camera 7, scheduling send in 100ms
📡 [HOOK-DEBUG] Sending view update for camera 7
  viewToSend: {yaw: 45, pitch: 10, fov: 75}
  
Backend Console:
📥 [SERVER-DEBUG] View update received from client client_1234_abc for camera 7
📡 [SERVER-DEBUG] Broadcasting to camera 7 subscribers
✅ [SERVER-DEBUG] Sent to client client_5678_xyz
📊 [SERVER-DEBUG] Broadcast complete:
  sent: 1
  skipped: 1  (sender)
  
Window 2 Console:
📥 [SYNC-DEBUG] WebSocket message received: { type: 'view_update' }
📨 [HOOK-DEBUG] handleRemoteViewUpdate called for camera 7
  updatedBy: 'client_1234_abc'
  myClientId: 'client_5678_xyz'
  isFromSelf: false
✨ [HOOK-DEBUG] Applying remote view update
🎨 [HOOK-DEBUG] View state updated
```

---

## 🔧 **Quick Debugging Commands**

### **Filter Console Logs**

```javascript
// In browser console, filter by:
[SYNC-DEBUG]    // Frontend WebSocket client
[HOOK-DEBUG]    // React hook
[SERVER-DEBUG]  // Backend (in terminal)
```

### **Check Connection State**

```javascript
// In browser console:
cameraViewSyncClient.isConnected()
cameraViewSyncClient.ws?.readyState
// 0=CONNECTING, 1=OPEN, 2=CLOSING, 3=CLOSED

cameraViewSyncClient.clientId
// Should be set after connection

cameraViewSyncClient.listeners
// See subscribed cameras
```

### **Check Backend State**

Add this to backend if needed:
```javascript
// In server.js after sync service init:
setInterval(() => {
  console.log('Sync Status:', {
    totalClients: cameraViewSyncService.getClientsCount(),
    cameras: Array.from(cameraViewSyncService.cameraViews.keys())
  });
}, 10000); // Every 10 seconds
```

---

## 📝 **Debugging Checklist**

When sync fails, check these in order:

- [ ] **Both windows show:** `✅ WebSocket OPENED successfully!`
- [ ] **Both windows show:** `✅ CLIENT ID ASSIGNED`
- [ ] **Backend shows:** `totalClients: 2`
- [ ] **Both windows show:** `📤 Subscribe message sent: SUCCESS`
- [ ] **Backend shows:** `totalSubscribers: 2` for same camera
- [ ] **No dropped messages:** Search for `MESSAGE DROPPED!`
- [ ] **No reconnect limit:** Search for `MAX RECONNECTION ATTEMPTS`
- [ ] **Same camera ID:** Both windows subscribed to same camera
- [ ] **After reconnect:** Subscriptions re-established

---

## 🎓 **Understanding the Flow**

```
User Action (Window 1)
   ↓
Local View Changes
   ↓
useEffect Triggered (with throttle)
   ↓
updateCameraView() called
   ↓
WebSocket Send (if OPEN)
   ↓
Backend Receives
   ↓
Backend Broadcasts (excluding sender)
   ↓
Window 2 Receives
   ↓
handleRemoteViewUpdate() called
   ↓
Check: Is from self? NO
   ↓
Set isUpdatingFromRemote flag
   ↓
Update local view state
   ↓
Camera view updates on screen
   ↓
Clear flag after 50ms
```

---

## 🚨 **Most Likely Issues Based on Symptoms**

### **"Sync works on first load, stops after a few minutes"**
→ Issue #1 or Issue #9 (Reconnection problems)

### **"Sync works sometimes, not others, randomly"**
→ Issue #2 (Race condition - messages dropped)

### **"One window sends, other doesn't receive"**
→ Issue #6 (Subscription lost on server)

### **"Both windows send, neither receives"**
→ Issue #4 (Client ID not set)

### **"Sync is very laggy"**
→ Not an issue - ngrok adds latency (100-200ms normal)

### **"Works on localhost, not on ngrok"**
→ Check `USE_NGROK` flag in `axiosConfig.js`

---

**Last Updated:** November 6, 2025

