# 🔍 Camera Sync Debug - Quick Reference

## 🚀 Quick Start

### 1. **Open Two Browser Windows**
- Window 1 + Window 2: Same patrol view, same camera ID
- Both: Press F12, open Console tab

### 2. **Load Debug Helper (Optional)**
```javascript
// Copy sync-debug-helper.js into console, then run:
startSyncDebug()
```

### 3. **Check Connection**
Look for these in BOTH windows:
```
✅ [SYNC-DEBUG] WebSocket OPENED successfully!
✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: client_xxx
📤 [SYNC-DEBUG] Subscribe message sent: SUCCESS
```

---

## 🔴 **Critical Issues** (Stop Everything!)

| Log Message | Problem | Fix |
|------------|---------|-----|
| `🛑 MAX RECONNECTION ATTEMPTS REACHED!` | Dead sync | Refresh page |
| `❌ MESSAGE DROPPED! ... messageType: 'subscribe'` | Not subscribed | Refresh page |
| `⚠️ WebSocket not open, cannot send message` | WS not ready | Race condition |

---

## ⚠️ **Warning Signs** (Needs Investigation)

| What You See | Likely Cause |
|--------------|--------------|
| Connection works, then stops after 2-5 min | Reconnection failing |
| Subscribe SUCCESS but no messages | Server doesn't have subscription |
| Messages sent but not received | WebSocket state mismatch |
| Different camera IDs in windows | Wrong camera (won't sync) |
| No CLIENT ID ASSIGNED log | Connection succeeded but handshake failed |

---

## 📊 **Debug Log Emoji Guide**

| Emoji | Meaning | Good/Bad |
|-------|---------|----------|
| ✅ | Success | ✅ Good |
| ❌ | Error/Failure | 🔴 Bad |
| 🛑 | Critical Stop | 🔴 Critical |
| ⚠️ | Warning | 🟡 Check |
| 🔌 | Connection event | ℹ️ Info |
| 📤 | Sending | ℹ️ Info |
| 📥 | Receiving | ℹ️ Info |
| 🔄 | Reconnecting | 🟡 Check |
| 🚫 | Blocked | ✅ Good (prevents loops) |
| 🔒 | Flag set | ✅ Good |
| 🔓 | Flag cleared | ✅ Good |

---

## ✅ **Healthy Connection (What You Want to See)**

### Window 1:
```
✅ [SYNC-DEBUG] WebSocket OPENED successfully!
✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: client_1234_abc
📤 [SYNC-DEBUG] Subscribe message sent: SUCCESS
```

### Window 2:
```
✅ [SYNC-DEBUG] WebSocket OPENED successfully!
✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: client_5678_xyz
📤 [SYNC-DEBUG] Subscribe message sent: SUCCESS
```

### Backend:
```
✅ [SERVER-DEBUG] Client client_1234_abc subscribed to camera 7
  totalSubscribers: 1
✅ [SERVER-DEBUG] Client client_5678_xyz subscribed to camera 7
  totalSubscribers: 2
```

### Move Camera in Window 1:
```
Window 1:
📡 [HOOK-DEBUG] Sending view update for camera 7

Backend:
📥 [SERVER-DEBUG] View update received from client client_1234_abc
📊 [SERVER-DEBUG] Broadcast complete: sent: 1

Window 2:
📥 [SYNC-DEBUG] WebSocket message received: view_update
✨ [HOOK-DEBUG] Applying remote view update
```

---

## 🔍 **Console Search Terms**

Paste these in console filter box:

| Search Term | Shows |
|-------------|-------|
| `[SYNC-DEBUG]` | Frontend WebSocket client |
| `[HOOK-DEBUG]` | React hook activity |
| `[SERVER-DEBUG]` | Backend logs (in terminal) |
| `MESSAGE DROPPED` | Critical: Lost messages |
| `MAX RECONNECTION` | Critical: Dead sync |
| `CLIENT ID ASSIGNED` | Client ready |
| `Subscribe message sent` | Subscription attempts |

---

## 🧪 **Quick Tests**

### Test 1: Connection Alive?
```javascript
// In console:
cameraViewSyncClient.isConnected()
// Should return: true
```

### Test 2: Client ID Set?
```javascript
cameraViewSyncClient.clientId
// Should return: 'client_1234567890_abcxyz' (not null/undefined)
```

### Test 3: Subscribed Cameras?
```javascript
Array.from(cameraViewSyncClient.listeners.keys())
// Should return: ['7'] (your camera IDs)
```

### Test 4: WebSocket State?
```javascript
cameraViewSyncClient.ws?.readyState
// Should return: 1 (OPEN)
// 0=CONNECTING, 1=OPEN, 2=CLOSING, 3=CLOSED
```

---

## 🔧 **Quick Fixes**

| Problem | Fix |
|---------|-----|
| Sync not working | Refresh BOTH windows |
| Max reconnect reached | Refresh page |
| Messages dropped | Backend/frontend restart |
| Different camera IDs | Navigate to same patrol |
| ngrok issues | Check `USE_NGROK` in `axiosConfig.js` |
| Works on localhost, not ngrok | Set `USE_NGROK = true` |
| Works on ngrok, not localhost | Set `USE_NGROK = false` |

---

## 📋 **10-Second Checklist**

When sync fails:

1. [ ] Both windows: `WebSocket OPENED` ✅
2. [ ] Both windows: `CLIENT ID ASSIGNED` ✅
3. [ ] Backend: `totalClients: 2` ✅
4. [ ] Both windows: `Subscribe message sent: SUCCESS` ✅
5. [ ] Backend: `totalSubscribers: 2` ✅
6. [ ] Both windows: Same camera ID ✅
7. [ ] No `MESSAGE DROPPED` anywhere ✅
8. [ ] No `MAX RECONNECTION` ✅

If any ❌ → Refresh and try again

---

## 🐛 **Top 3 Most Common Issues**

### #1: Race Condition (Messages Dropped)
**Logs:**
```
❌ [SYNC-DEBUG] MESSAGE DROPPED! WebSocket not open
```
**Fix:** Need to queue messages or delay subscription

### #2: Reconnection Limit Reached
**Logs:**
```
🛑 [SYNC-DEBUG] MAX RECONNECTION ATTEMPTS REACHED!
```
**Fix:** Refresh page

### #3: Subscription Lost After Reconnect
**Logs:**
```
✅ [SYNC-DEBUG] WebSocket OPENED successfully!
[No subscription logs after this]
```
**Fix:** Need to auto-resubscribe after reconnect

---

## 📞 **Need More Info?**

- **Full Guide:** See `SYNC_DEBUGGING_GUIDE.md`
- **Root Causes:** See earlier analysis (10 issues identified)
- **Debug Helper:** Use `sync-debug-helper.js` in console

---

**Last Updated:** November 6, 2025

