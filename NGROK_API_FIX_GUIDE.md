# 🔧 ngrok API Fix - React App CORS Solution

## 🎯 The Problem

**Browser works, React app doesn't!**

```
✅ Direct browser: https://your-ngrok-url.dev/api/health → Works!
❌ React app: API calls → CORS error or 403 Forbidden
```

**Why?** ngrok's free tier shows a warning page that blocks programmatic API requests.

---

## ✅ The Solution

Created a centralized axios configuration that adds the **`ngrok-skip-browser-warning`** header to all API requests!

---

## 📝 What Was Done

### 1. Created `frontend/src/services/axiosConfig.js`

A centralized axios instance that:
- ✅ Automatically adds `ngrok-skip-browser-warning: true` header
- ✅ Handles errors gracefully with helpful console messages
- ✅ Easy toggle between ngrok and localhost
- ✅ Request/response logging for debugging

**Usage:**
```javascript
import axiosInstance from '../services/axiosConfig';

// Instead of:
axios.get(`${hostname}/api/cameras/${id}`, headers);

// Use:
axiosInstance.get(`/api/cameras/${id}`);
```

### 2. Updated `CameraView.jsx` (Example)

**Before:**
```javascript
import axios from "axios";

const hostname = "https://emory-unhit-proceedingly.ngrok-free.dev";
const headers = {
  headers: new Headers({
    "ngrok-skip-browser-warning": "69420",
  })
}

const response = await axios.get(`${hostname}/api/cameras/patrol/${id}`, headers);
```

**After:**
```javascript
import axiosInstance from "../services/axiosConfig";

// No need for hostname or headers!
const response = await axiosInstance.get(`/api/cameras/patrol/${id}`);
```

---

## 🚀 How to Apply to Other Files

You need to update these files:

1. ✅ **`CameraView.jsx`** - DONE!
2. **`PatrolForm.jsx`**
3. **`PatrolList.jsx`**
4. **`PatrolView.jsx`**
5. **`PatrolEdit.jsx`**
6. **`ThreeDViewer.jsx`**
7. **`PlayerModal.jsx`**

### Steps for Each File:

#### Step 1: Update Import
```javascript
// BEFORE:
import axios from "axios";

// AFTER:
import axiosInstance from "../services/axiosConfig";
// Or: import axiosInstance, { hostname } from "../services/axiosConfig";
//     (if you need hostname for other purposes)
```

#### Step 2: Remove hostname and headers
```javascript
// BEFORE:
const hostname = "https://emory-unhit-proceedingly.ngrok-free.dev";
const headers = {
  headers: new Headers({
    "ngrok-skip-browser-warning": "69420",
  })
}

// AFTER:
// Delete these lines! axiosConfig handles it
```

#### Step 3: Replace axios with axiosInstance
```javascript
// BEFORE:
axios.get(`${hostname}/api/patrols`, headers)
axios.post(`${hostname}/api/patrols`, data, headers)
axios.put(`${hostname}/api/patrols/${id}`, data, headers)
axios.delete(`${hostname}/api/patrols/${id}`, headers)

// AFTER:
axiosInstance.get(`/api/patrols`)
axiosInstance.post(`/api/patrols`, data)
axiosInstance.put(`/api/patrols/${id}`, data)
axiosInstance.delete(`/api/patrols/${id}`)
```

---

## 📋 Quick Reference

### Common Patterns

#### GET Request
```javascript
// Before
const response = await axios.get(`${hostname}/api/cameras/${id}`, headers);

// After
const response = await axiosInstance.get(`/api/cameras/${id}`);
```

#### POST Request
```javascript
// Before
const response = await axios.post(`${hostname}/api/cameras`, data, headers);

// After
const response = await axiosInstance.post(`/api/cameras`, data);
```

#### File Upload (multipart/form-data)
```javascript
// Before
await axios.post(`${hostname}/api/videos/upload`, formData, {
  headers: {
    "Content-Type": "multipart/form-data",
    "ngrok-skip-browser-warning": "69420"
  }
});

// After
await axiosInstance.post(`/api/videos/upload`, formData, {
  headers: {
    "Content-Type": "multipart/form-data",
  }
});
// ngrok-skip-browser-warning is added automatically!
```

#### DELETE Request
```javascript
// Before
await axios.delete(`${hostname}/api/cameras/${id}`, headers);

// After
await axiosInstance.delete(`/api/cameras/${id}`);
```

---

## 🔧 Configuration Options

### Switch Between ngrok and Localhost

Edit `frontend/src/services/axiosConfig.js`:

```javascript
// For ngrok
const USE_NGROK = true;
const NGROK_HOSTNAME = 'emory-unhit-proceedingly.ngrok-free.dev';

// For localhost
const USE_NGROK = false;
const LOCAL_HOSTNAME = 'http://localhost:5000';
```

### Update ngrok URL

When you restart ngrok and get a new URL:

1. Update `frontend/src/services/axiosConfig.js`:
   ```javascript
   const NGROK_HOSTNAME = 'your-new-url.ngrok-free.dev';
   ```

2. Restart frontend:
   ```bash
   cd frontend
   npm run dev
   ```

---

## 🐛 Troubleshooting

### Issue 1: Still getting CORS errors

**Check:**
1. Backend is running: `cd backend && npm start`
2. ngrok is running: `ngrok http 5000`
3. ngrok URL matches in `axiosConfig.js`
4. Frontend restarted after changes: `cd frontend && npm run dev`

**Solution:**
```bash
# Restart everything
Ctrl+C (all terminals)

# Start backend
cd backend
npm start

# Start ngrok  
ngrok http 5000

# Update URL in axiosConfig.js
# Then start frontend
cd frontend
npm run dev
```

### Issue 2: 403 Forbidden

**Cause:** ngrok warning page is blocking the request

**Solution:**
1. Visit your ngrok URL in browser first: `https://your-url.ngrok-free.dev`
2. Click "Visit Site" button
3. Try API call again

**Or:** Upgrade to ngrok Pro to remove warning page

### Issue 3: Network Error

**Check:**
```bash
# Test if backend is accessible
curl https://your-url.ngrok-free.dev/api/health

# Should return:
{"status":"OK","message":"Server is running",...}
```

If this fails → Backend or ngrok is down

### Issue 4: Wrong URL format

**❌ Wrong:**
```javascript
const NGROK_HOSTNAME = 'https://emory-unhit-proceedingly.ngrok-free.dev';
```

**✅ Correct:**
```javascript
const NGROK_HOSTNAME = 'emory-unhit-proceedingly.ngrok-free.dev';
```

No `https://` or `http://` prefix!

---

## 🎯 Testing Checklist

After updating a file:

- [ ] Import changed to `axiosInstance`
- [ ] Removed `hostname` constant
- [ ] Removed `headers` constant  
- [ ] All `axios.` changed to `axiosInstance.`
- [ ] Removed `${hostname}` from URLs
- [ ] URLs start with `/api/...`
- [ ] Removed `,headers` from requests
- [ ] File saved
- [ ] No console errors
- [ ] API calls working

---

## 📊 Benefits of This Approach

### Before:
```javascript
// ❌ Scattered configuration
const hostname = "https://..."; // In every file
const headers = { ... };         // In every file
axios.get(`${hostname}/api/...`, headers); // Verbose
```

**Problems:**
- 📝 Update URL in 7+ files when ngrok changes
- 🐛 Easy to forget headers
- 🔧 Inconsistent error handling
- 📋 Hard to debug

### After:
```javascript
// ✅ Centralized configuration
import axiosInstance from '../services/axiosConfig';
axiosInstance.get(`/api/...`); // Simple!
```

**Benefits:**
- 📝 Update URL in ONE place
- ✅ Headers added automatically
- 🎯 Consistent error handling
- 🔍 Built-in request/response logging
- 🐛 Easy debugging

---

## 🔍 Debugging

### Enable Detailed Logging

Already enabled in `axiosConfig.js`! Check browser console for:

```
API Request: GET /api/cameras/patrol/1
API Response: 200 /api/cameras/patrol/1
```

### Common Console Messages

**Success:**
```
API Request: GET /api/cameras
API Response: 200 /api/cameras
```

**ngrok Warning Page:**
```
❌ 403 Forbidden - ngrok warning page might be blocking. 
   Click "Visit Site" in ngrok first!
```

**Backend Down:**
```
❌ 502 Bad Gateway - Backend server might be down
```

**Network Issue:**
```
❌ Network error - Check if backend is running and ngrok tunnel is active
```

---

## 📚 Additional Files to Update

### PatrolForm.jsx Example

```javascript
// Before:
import axios from "axios";
const hostname = "https://emory-unhit-proceedingly.ngrok-free.dev";

const handleSubmit = async () => {
  const response = await axios.post(`${hostname}/api/patrols`, data, headers);
};

// After:
import axiosInstance from "../services/axiosConfig";

const handleSubmit = async () => {
  const response = await axiosInstance.post(`/api/patrols`, data);
};
```

### PatrolList.jsx Example

```javascript
// Before:
import axios from "axios";
const hostname = "https://emory-unhit-proceedingly.ngrok-free.dev";

useEffect(() => {
  axios.get(`${hostname}/api/patrols`, headers).then(res => {...});
}, []);

// After:
import axiosInstance from "../services/axiosConfig";

useEffect(() => {
  axiosInstance.get(`/api/patrols`).then(res => {...});
}, []);
```

---

## ✅ Summary

**What you need to do:**

1. ✅ **CameraView.jsx is already updated!**
2. Update remaining 6 files following the same pattern
3. Restart frontend: `npm run dev`
4. Test API calls

**Key Changes:**
- Import `axiosInstance` instead of `axios`
- Remove `hostname` and `headers` constants
- Use `/api/...` instead of `${hostname}/api/...`
- Remove `,headers` parameter from requests

**Result:** API calls from React app will now work with ngrok! 🎉

---

**Last Updated:** November 5, 2025  
**Status:** ✅ CameraView.jsx updated, 6 files remaining

