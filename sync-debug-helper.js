/**
 * Camera Sync Debug Helper
 * 
 * Paste this into browser console to get real-time sync debugging info
 * 
 * Usage:
 *   1. Open browser console (F12)
 *   2. Copy and paste this entire script
 *   3. Run: startSyncDebug()
 *   4. To stop: stopSyncDebug()
 */

window.syncDebugger = {
  interval: null,
  messageCount: 0,
  lastMessages: [],
  startTime: Date.now(),
  
  getStatus() {
    try {
      const client = window.cameraViewSyncClient || cameraViewSyncClient;
      const ws = client?.ws;
      
      const status = {
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - this.startTime) / 1000) + 's',
        
        // Connection Info
        wsExists: !!ws,
        wsState: ws?.readyState,
        wsStateText: ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'][ws?.readyState] || 'NO_WS',
        wsUrl: ws?.url || 'N/A',
        
        // Client Info
        clientId: client?.clientId || 'NOT_SET',
        isConnected: client?.isConnected() || false,
        reconnectAttempts: client?.reconnectAttempts || 0,
        maxReconnectAttempts: client?.maxReconnectAttempts || 5,
        
        // Subscription Info
        subscribedCameras: Array.from(client?.listeners?.keys() || []),
        totalListeners: client?.listeners?.size || 0,
        
        // Message Stats
        messagesReceived: this.messageCount,
        lastMessages: this.lastMessages.slice(-5)
      };
      
      return status;
    } catch (error) {
      return { error: error.message };
    }
  },
  
  printStatus() {
    const status = this.getStatus();
    
    console.log('%c═══════════════════════════════════════════════', 'color: #3498db; font-weight: bold');
    console.log('%c🔍 CAMERA SYNC DEBUG STATUS', 'color: #3498db; font-weight: bold; font-size: 14px');
    console.log('%c═══════════════════════════════════════════════', 'color: #3498db; font-weight: bold');
    
    // Connection Status
    const wsColor = status.wsStateText === 'OPEN' ? '#27ae60' : '#e74c3c';
    console.log(`%c🔌 WebSocket: %c${status.wsStateText}`, 'color: #95a5a6', `color: ${wsColor}; font-weight: bold`);
    console.log(`   URL: ${status.wsUrl}`);
    console.log(`   State Code: ${status.wsState}`);
    
    // Client Status
    const clientColor = status.clientId !== 'NOT_SET' ? '#27ae60' : '#e74c3c';
    console.log(`%c👤 Client ID: %c${status.clientId}`, 'color: #95a5a6', `color: ${clientColor}; font-weight: bold`);
    console.log(`   Connected: ${status.isConnected ? '✅' : '❌'}`);
    
    // Reconnection Status
    if (status.reconnectAttempts > 0) {
      const reconnectColor = status.reconnectAttempts >= status.maxReconnectAttempts ? '#e74c3c' : '#f39c12';
      console.log(`%c🔄 Reconnect Attempts: %c${status.reconnectAttempts}/${status.maxReconnectAttempts}`, 
        'color: #95a5a6', `color: ${reconnectColor}; font-weight: bold`);
      
      if (status.reconnectAttempts >= status.maxReconnectAttempts) {
        console.log('%c   ⚠️  MAX ATTEMPTS REACHED - SYNC DEAD UNTIL PAGE REFRESH!', 'color: #e74c3c; font-weight: bold');
      }
    }
    
    // Subscription Status
    console.log(`%c📡 Subscriptions:`, 'color: #95a5a6');
    if (status.subscribedCameras.length > 0) {
      console.log(`   Cameras: [${status.subscribedCameras.join(', ')}]`);
      console.log(`   Total Listeners: ${status.totalListeners}`);
    } else {
      console.log('%c   ⚠️  NO SUBSCRIPTIONS!', 'color: #f39c12; font-weight: bold');
    }
    
    // Message Stats
    console.log(`%c📨 Messages:`, 'color: #95a5a6');
    console.log(`   Total Received: ${status.messagesReceived}`);
    if (status.lastMessages.length > 0) {
      console.log(`   Last ${status.lastMessages.length}:`);
      status.lastMessages.forEach((msg, i) => {
        console.log(`     ${i + 1}. ${msg.type} (camera ${msg.cameraId || 'N/A'}) - ${msg.time}`);
      });
    } else {
      console.log('%c   ⚠️  NO MESSAGES RECEIVED YET!', 'color: #f39c12; font-weight: bold');
    }
    
    // Uptime
    console.log(`%c⏱️  Uptime: ${status.uptime}`, 'color: #95a5a6');
    
    console.log('%c═══════════════════════════════════════════════', 'color: #3498db; font-weight: bold');
    
    // Health Check
    this.healthCheck(status);
  },
  
  healthCheck(status) {
    const issues = [];
    
    if (status.wsStateText !== 'OPEN') {
      issues.push('❌ WebSocket not OPEN');
    }
    
    if (status.clientId === 'NOT_SET') {
      issues.push('❌ Client ID not assigned');
    }
    
    if (status.subscribedCameras.length === 0) {
      issues.push('⚠️  Not subscribed to any cameras');
    }
    
    if (status.reconnectAttempts >= status.maxReconnectAttempts) {
      issues.push('🛑 Max reconnect attempts reached - CRITICAL!');
    }
    
    if (status.messagesReceived === 0 && status.subscribedCameras.length > 0) {
      issues.push('⚠️  Subscribed but no messages received');
    }
    
    if (issues.length > 0) {
      console.log('%c⚠️  ISSUES DETECTED:', 'color: #e74c3c; font-weight: bold; font-size: 12px');
      issues.forEach(issue => {
        console.log(`   ${issue}`);
      });
    } else {
      console.log('%c✅ ALL SYSTEMS HEALTHY!', 'color: #27ae60; font-weight: bold; font-size: 12px');
    }
    console.log('');
  },
  
  trackMessages() {
    try {
      const client = window.cameraViewSyncClient || cameraViewSyncClient;
      if (!client?.ws) return;
      
      // Intercept WebSocket messages
      const originalOnMessage = client.ws.onmessage;
      client.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.messageCount++;
          this.lastMessages.push({
            type: message.type,
            cameraId: message.cameraId,
            time: new Date().toLocaleTimeString()
          });
          
          // Keep only last 10 messages
          if (this.lastMessages.length > 10) {
            this.lastMessages.shift();
          }
        } catch (e) {
          // Ignore parse errors
        }
        
        // Call original handler
        if (originalOnMessage) {
          originalOnMessage.call(client.ws, event);
        }
      };
    } catch (error) {
      console.error('Failed to track messages:', error);
    }
  }
};

// Main functions
window.startSyncDebug = function(intervalSeconds = 5) {
  console.log('%c🚀 Starting Camera Sync Debugger...', 'color: #3498db; font-weight: bold; font-size: 14px');
  console.log(`Updates every ${intervalSeconds} seconds. Run stopSyncDebug() to stop.`);
  console.log('');
  
  window.syncDebugger.startTime = Date.now();
  window.syncDebugger.messageCount = 0;
  window.syncDebugger.lastMessages = [];
  window.syncDebugger.trackMessages();
  
  // Print initial status
  window.syncDebugger.printStatus();
  
  // Start interval
  window.syncDebugger.interval = setInterval(() => {
    window.syncDebugger.printStatus();
  }, intervalSeconds * 1000);
};

window.stopSyncDebug = function() {
  if (window.syncDebugger.interval) {
    clearInterval(window.syncDebugger.interval);
    window.syncDebugger.interval = null;
    console.log('%c🛑 Camera Sync Debugger stopped.', 'color: #e74c3c; font-weight: bold');
  } else {
    console.log('Debugger was not running.');
  }
};

window.getSyncStatus = function() {
  return window.syncDebugger.getStatus();
};

// Show instructions
console.log('%c═══════════════════════════════════════════════', 'color: #3498db; font-weight: bold');
console.log('%c📋 CAMERA SYNC DEBUG HELPER LOADED', 'color: #3498db; font-weight: bold; font-size: 14px');
console.log('%c═══════════════════════════════════════════════', 'color: #3498db; font-weight: bold');
console.log('');
console.log('%cAvailable Commands:', 'color: #2ecc71; font-weight: bold');
console.log('  startSyncDebug()      - Start monitoring (updates every 5s)');
console.log('  startSyncDebug(10)    - Start monitoring (custom interval in seconds)');
console.log('  stopSyncDebug()       - Stop monitoring');
console.log('  getSyncStatus()       - Get current status object');
console.log('');
console.log('%cExample:', 'color: #f39c12; font-weight: bold');
console.log('  startSyncDebug()      // Start with default 5s interval');
console.log('');
console.log('%c👉 Run startSyncDebug() to begin!', 'color: #2ecc71; font-weight: bold; font-size: 12px');
console.log('');

