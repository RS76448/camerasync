# 🌐 ngrok Setup Guide for Camera Synchronization

## Overview
This guide will help you set up camera view synchronization using ngrok to access your application from anywhere.

## ✅ What's Been Fixed

1. **Frontend now uses `wss://`** (secure WebSocket) for ngrok
2. **Backend CORS configured** to accept ngrok connections  
3. **WebSocket server enhanced** for ngrok compatibility
4. **Easy toggle** between ngrok and localhost

---

## 🚀 Quick Setup

### Step 1: Update Your ngrok URL

In `frontend/src/services/cameraViewSync.js`:

```javascript
class CameraViewSyncClient {
  constructor() {
    // 👇 UPDATE THIS
    this.useNgrok = true; // Set to true for ngrok, false for localhost
    this.ngrokHostname = "YOUR-NGROK-URL.ngrok-free.app"; // Your ngrok URL (without https://)
    this.localPort = 5000;
    // ...
  }
}
```

**Example:**
```javascript
this.ngrokHostname = "emory-unhit-proceedingly.ngrok-free.app";
```

### Step 2: Start ngrok

**Option A: HTTP Tunnel**
```bash
ngrok http 5000
```

**Option B: With Custom Domain (ngrok Pro)**
```bash
ngrok http 5000 --domain=your-domain.ngrok-free.app
```

You'll see output like:
```
Forwarding: https://emory-unhit-proceedingly.ngrok-free.app -> http://localhost:5000
```

### Step 3: Copy Your ngrok URL

Copy the URL (without `https://` or `http://`):
```
emory-unhit-proceedingly.ngrok-free.app
```

### Step 4: Update Frontend Config

Paste it in `frontend/src/services/cameraViewSync.js`:
```javascript
this.ngrokHostname = "emory-unhit-proceedingly.ngrok-free.app";
```

### Step 5: Restart Your Application

```bash
# Backend
cd backend
npm start

# Frontend (new terminal)
cd frontend
npm run dev
```

---

## 🔍 Verification Steps

### 1. Check Backend Console

You should see:
```
Server is running on port 5000
WebSocket server running at ws://localhost:5000/ws/camera-sync
Camera View Sync WebSocket Server initialized
```

### 2. Check Frontend Console

Open browser console (F12), you should see:
```
Connecting to camera sync WebSocket: wss://emory-unhit-proceedingly.ngrok-free.app/ws/camera-sync
Camera sync WebSocket connected
Connected with client ID: client_xxx
```

### 3. Check ngrok Dashboard

In ngrok console, you should see WebSocket upgrade requests:
```
HTTP Requests
---------------
GET /ws/camera-sync    101 Switching Protocols
```

---

## 🐛 Troubleshooting

### Issue 1: "WebSocket connection failed"

**Problem:** Connection to WebSocket fails

**Solutions:**

1. **Verify ngrok is running:**
   ```bash
   # You should see the tunnel status
   ngrok http 5000
   ```

2. **Check the URL format:**
   - ✅ Correct: `emory-unhit-proceedingly.ngrok-free.app`
   - ❌ Wrong: `https://emory-unhit-proceedingly.ngrok-free.app`
   - ❌ Wrong: `wss://emory-unhit-proceedingly.ngrok-free.app`

3. **Ensure `useNgrok = true`:**
   ```javascript
   this.useNgrok = true; // Must be true!
   ```

4. **Clear browser cache** and reload (Ctrl+F5)

### Issue 2: "403 Forbidden" or ngrok warning page

**Problem:** ngrok shows a warning page before connecting

**Solution:** This is normal for free ngrok accounts. Click "Visit Site" to proceed.

**For production:** Upgrade to ngrok Pro to remove the warning page.

### Issue 3: Connection works locally but not via ngrok

**Problem:** WebSocket works on localhost but not through ngrok

**Solutions:**

1. **Check if backend is accessible:**
   ```bash
   # Test from browser or curl
   https://your-ngrok-url.ngrok-free.app/api/health
   ```

2. **Verify CORS is configured:**
   In `backend/server.js`, ensure:
   ```javascript
   app.use(cors({
     origin: '*', // Allows all origins
     credentials: true
   }));
   ```

3. **Check WebSocket upgrade:**
   In backend console, look for:
   ```
   WebSocket connection request from: your-ngrok-url.ngrok-free.app
   ```

### Issue 4: "Reconnection failed" messages

**Problem:** WebSocket keeps disconnecting

**Solutions:**

1. **ngrok free tier has connection limits**
   - Max 40 connections/minute
   - Consider upgrading for production

2. **Increase reconnection attempts:**
   In `frontend/src/services/cameraViewSync.js`:
   ```javascript
   this.maxReconnectAttempts = 10; // Increase from 5
   this.reconnectDelay = 3000; // Increase delay
   ```

### Issue 5: Mixed content error (HTTP/HTTPS)

**Problem:** Browser blocks WebSocket due to mixed content

**Solution:** This shouldn't happen with `wss://`, but if it does:

1. Ensure you're using `wss://` not `ws://`
2. Access your frontend via `https://` (ngrok URL)
3. Check browser console for security errors

---

## 📝 Configuration Options

### Option 1: Quick Toggle (Current)

In `frontend/src/services/cameraViewSync.js`:
```javascript
this.useNgrok = true; // Switch between true/false
```

### Option 2: Environment Variables (Recommended for Production)

**Step 1:** Create `.env` in frontend folder:
```env
VITE_USE_NGROK=true
VITE_NGROK_HOSTNAME=your-url.ngrok-free.app
VITE_LOCAL_PORT=5000
```

**Step 2:** Update `cameraViewSync.js`:
```javascript
constructor() {
  this.useNgrok = import.meta.env.VITE_USE_NGROK === 'true';
  this.ngrokHostname = import.meta.env.VITE_NGROK_HOSTNAME || 'localhost';
  this.localPort = import.meta.env.VITE_LOCAL_PORT || 5000;
  // ...
}
```

**Step 3:** Restart frontend:
```bash
cd frontend
npm run dev
```

---

## 🌍 Testing Across Multiple Devices

### Test Scenario 1: Same Network
```
Device 1: PC at https://your-ngrok-url.ngrok-free.app
Device 2: Laptop at https://your-ngrok-url.ngrok-free.app
Action: Rotate camera on Device 1
Result: Device 2 should sync immediately ✅
```

### Test Scenario 2: Different Networks
```
Device 1: Office PC at https://your-ngrok-url.ngrok-free.app
Device 2: Mobile at home at https://your-ngrok-url.ngrok-free.app
Action: Rotate camera on Device 1
Result: Mobile should sync immediately ✅
```

### Test Scenario 3: Multiple Users
```
User A: Security Guard at Station 1
User B: Security Guard at Station 2  
User C: Supervisor at Main Office
All: Viewing Camera #5 at https://your-ngrok-url.ngrok-free.app
Action: User A rotates the view
Result: Users B & C see the rotation ✅
```

---

## 🔐 Security Considerations

### For Development (Current Setup)
- ✅ Uses secure WebSocket (`wss://`)
- ⚠️ Accepts all origins (`origin: '*'`)
- ⚠️ No authentication on WebSocket

### For Production (Recommended)

1. **Restrict CORS origins:**
   ```javascript
   app.use(cors({
     origin: [
       'https://your-ngrok-url.ngrok-free.app',
       'https://your-production-domain.com'
     ]
   }));
   ```

2. **Add WebSocket authentication:**
   ```javascript
   verifyClient: (info) => {
     const token = info.req.headers['sec-websocket-protocol'];
     return validateToken(token); // Your auth logic
   }
   ```

3. **Use ngrok authentication:**
   ```bash
   ngrok http 5000 --auth="username:password"
   ```

4. **Rate limiting:**
   Install express-rate-limit:
   ```bash
   npm install express-rate-limit
   ```

---

## 📊 ngrok Dashboard

Access your ngrok dashboard at: http://localhost:4040

Here you can see:
- All HTTP requests
- WebSocket connections
- Traffic statistics
- Request/response details

---

## 💡 Pro Tips

1. **Static domain (ngrok Pro):**
   ```bash
   ngrok http 5000 --domain=my-cameras.ngrok-free.app
   ```
   Your URL won't change each restart!

2. **ngrok configuration file:**
   Create `~/.ngrok2/ngrok.yml`:
   ```yaml
   tunnels:
     camera-sync:
       proto: http
       addr: 5000
       inspect: true
   ```
   
   Start with:
   ```bash
   ngrok start camera-sync
   ```

3. **Monitor connections:**
   Add logging in backend:
   ```javascript
   setInterval(() => {
     console.log(`Active WebSocket clients: ${this.clients.size}`);
   }, 30000); // Log every 30 seconds
   ```

---

## 🆘 Still Having Issues?

### Check These Files:

1. **Frontend WebSocket Client:**
   - File: `frontend/src/services/cameraViewSync.js`
   - Line 4: `this.useNgrok = true`
   - Line 5: `this.ngrokHostname = "YOUR-URL"`

2. **Backend CORS:**
   - File: `backend/server.js`
   - Lines 20-25: CORS configuration

3. **Backend WebSocket:**
   - File: `backend/services/cameraViewSync.js`
   - Lines 15-18: verifyClient configuration

### Enable Debug Logging:

**Frontend (Browser Console):**
```javascript
// In cameraViewSync.js, add more logs:
console.log('WebSocket state:', this.ws.readyState);
console.log('Attempting connection to:', wsUrl);
```

**Backend (Terminal):**
```javascript
// In cameraViewSync.js, add:
console.log('All clients:', Array.from(this.clients.keys()));
console.log('Camera views:', Array.from(this.cameraViews.keys()));
```

---

## ✅ Success Checklist

- [ ] ngrok is running and showing tunnel URL
- [ ] ngrok URL is updated in `cameraViewSync.js` (without https://)
- [ ] `useNgrok = true` is set
- [ ] Backend is running on port 5000
- [ ] Frontend is running and accessible via ngrok URL
- [ ] Browser console shows "Camera sync WebSocket connected"
- [ ] Backend console shows "Client connected to camera sync"
- [ ] Green "Synced" badge appears on camera hover
- [ ] Camera rotation syncs across multiple browser windows

---

## 📚 Additional Resources

- [ngrok Documentation](https://ngrok.com/docs)
- [WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)
- [CORS Guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)

---

**Last Updated:** November 5, 2025  
**Status:** ✅ Ready for ngrok deployment

