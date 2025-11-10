// Import centralized configuration
import { getBaseURL } from './axiosConfig';

class CameraViewSyncClient {
  constructor() {
    this.ws = null;
    this.clientId = null;
    this.reconnectAttempts = 0;
    this.reconnectDelay = 2000;
    this.maxReconnectDelay = 30000;
    this.listeners = new Map(); // cameraId -> Set of callback functions
    this.isConnecting = false;
    this.pendingConnectPromise = null;
    this.messageQueue = [];
    this.heartbeatInterval = 15000;
    this.heartbeatTimer = null;
    this.lastMessageAt = Date.now();
    this.awaitingHeartbeatAck = false;
    this.missedHeartbeats = 0;
  }

  getWebSocketUrl() {
    const baseURL = getBaseURL();
    console.log('baseURL', baseURL);
    // Convert HTTP(S) URL to WebSocket URL
    if (baseURL.startsWith('https://')) {
      // For HTTPS (ngrok), use secure WebSocket (wss://)
      return baseURL.replace('https://', 'wss://') + '/ws/camera-sync';
    } else if (baseURL.startsWith('http://')) {
      // For HTTP (localhost), use non-secure WebSocket (ws://)
      return baseURL.replace('http://', 'ws://') + '/ws/camera-sync';
    } else {
      // Fallback to localhost
      console.warn('Unable to determine WebSocket protocol from baseURL:', baseURL);
      return `ws://localhost:5000/ws/camera-sync`;
    }
  }

  connect(url = null) {
    // Use provided URL or generate from config
    const wsUrl = url || this.getWebSocketUrl();
    this.lastMessageAt = Date.now();
    
    console.log('🔌 [SYNC-DEBUG] connect() called', {
      wsUrl,
      currentState: this.ws?.readyState,
      isConnecting: this.isConnecting,
      reconnectAttempts: this.reconnectAttempts,
      timestamp: new Date().toISOString()
    });
    
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log('✅ [SYNC-DEBUG] WebSocket already OPEN - returning existing connection');
      return Promise.resolve();
    }

    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      console.log('⚠️ [SYNC-DEBUG] WebSocket already CONNECTING - returning pending promise');
      return this.pendingConnectPromise || Promise.resolve();
    }

    if (this.pendingConnectPromise) {
      console.log('⚠️ [SYNC-DEBUG] Returning existing pending connection promise');
      return this.pendingConnectPromise;
    }

    this.isConnecting = true;
    this.pendingConnectPromise = new Promise((resolve, reject) => {
      try {
        console.log(`🚀 [SYNC-DEBUG] Creating new WebSocket connection to: ${wsUrl}`);
        this.ws = new WebSocket(wsUrl);
        console.log('📊 [SYNC-DEBUG] WebSocket object created:', {
          readyState: this.ws.readyState,
          url: this.ws.url
        });
        
        this.ws.onopen = () => {
          console.log('✅ [SYNC-DEBUG] WebSocket OPENED successfully!', {
            url: wsUrl,
            readyState: this.ws.readyState,
            reconnectAttempts: this.reconnectAttempts,
            timestamp: new Date().toISOString()
          });
          this.reconnectAttempts = 0;
          this.isConnecting = false;
          this.pendingConnectPromise = null;
          this.startHeartbeat();
          this.flushQueue();
          this.resubscribeAll();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            this.lastMessageAt = Date.now();
            this.awaitingHeartbeatAck = false;
            this.missedHeartbeats = 0;
            this.handleMessage(message);
          } catch (error) {
            console.error('❌ Error parsing WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('❌ [SYNC-DEBUG] WebSocket CLOSED', {
            code: event.code,
            reason: event.reason || 'No reason provided',
            wasClean: event.wasClean,
            reconnectAttempts: this.reconnectAttempts,
            subscribedCameras: Array.from(this.listeners.keys()),
            timestamp: new Date().toISOString()
          });
          this.isConnecting = false;
          this.pendingConnectPromise = null;
          this.stopHeartbeat();
          this.attemptReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('❌ WebSocket connection error:');
          console.error('Error event:', error);
          console.error('WebSocket URL:', wsUrl);
          console.error('WebSocket state:', this.ws?.readyState);
          console.error('This might be a CORS issue. Check:');
          console.error('1. Backend server is running');
          console.error('2. ngrok tunnel is active');
          console.error('3. ngrok URL is correct in config');
          console.error('4. Using wss:// for ngrok (not ws://)');
          this.isConnecting = false;
          this.pendingConnectPromise = null;
          this.stopHeartbeat();
          reject(error);
        };
      } catch (error) {
        this.isConnecting = false;
        this.pendingConnectPromise = null;
        this.stopHeartbeat();
        reject(error);
      }
    });

    return this.pendingConnectPromise;
  }

  attemptReconnect() {
    this.reconnectAttempts++;
    const delay = Math.min(
      this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );
    
    console.log(`🔄 [SYNC-DEBUG] Scheduling reconnection attempt ${this.reconnectAttempts} in ${delay}ms`, {
      subscribedCameras: Array.from(this.listeners.keys()),
      timestamp: new Date().toISOString()
    });
    
    setTimeout(() => {
      console.log(`⏰ [SYNC-DEBUG] Executing reconnection attempt ${this.reconnectAttempts}`);
      this.connect().catch(err => {
        console.error('❌ [SYNC-DEBUG] Reconnection failed:', err);
      });
    }, delay);
  }

  forceReconnect(reason) {
    console.warn('⚠️ [SYNC-DEBUG] Forcing WebSocket reconnect', {
      reason,
      timestamp: new Date().toISOString()
    });
    if (this.ws) {
      try {
        this.ws.close();
      } catch (error) {
        console.error('❌ [SYNC-DEBUG] Error closing WebSocket during forceReconnect:', error);
        this.attemptReconnect();
      }
    } else {
      this.attemptReconnect();
    }
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.lastMessageAt = Date.now();
    this.awaitingHeartbeatAck = false;
    this.missedHeartbeats = 0;
    this.heartbeatTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return;
      }

      if (this.awaitingHeartbeatAck) {
        this.missedHeartbeats += 1;
        console.warn('⚠️ [SYNC-DEBUG] Heartbeat acknowledgement missing', {
          missedHeartbeats: this.missedHeartbeats,
          threshold: 3,
          timestamp: new Date().toISOString()
        });
        if (this.missedHeartbeats >= 3) {
          console.warn('⚠️ [SYNC-DEBUG] Heartbeat threshold exceeded, forcing reconnect');
          this.forceReconnect('Heartbeat timeout');
          return;
        }
      } else {
        this.missedHeartbeats = 0;
      }

      try {
        const timestamp = Date.now();
        this.ws.send(JSON.stringify({ type: 'ping', timestamp }));
        this.awaitingHeartbeatAck = true;
        this.lastMessageAt = timestamp;
      } catch (error) {
        console.error('❌ [SYNC-DEBUG] Failed to send heartbeat, forcing reconnect', error);
        this.forceReconnect('Heartbeat send failure');
      }
    }, this.heartbeatInterval);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.awaitingHeartbeatAck = false;
    this.missedHeartbeats = 0;
  }

  flushQueue() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    if (!this.messageQueue.length) {
      return;
    }

    console.log(`📤 [SYNC-DEBUG] Flushing ${this.messageQueue.length} queued messages`, {
      timestamp: new Date().toISOString()
    });

    const queue = [...this.messageQueue];
    this.messageQueue = [];

    queue.forEach(message => {
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error('❌ [SYNC-DEBUG] Failed to send queued message, re-queueing', error);
        this.messageQueue.push(message);
      }
    });
  }

  resubscribeAll() {
    if (!this.listeners.size) {
      return;
    }

    console.log('🔁 [SYNC-DEBUG] Replaying subscriptions after reconnect', {
      cameraIds: Array.from(this.listeners.keys()),
      timestamp: new Date().toISOString()
    });

    this.listeners.forEach((callbacks, cameraId) => {
      if (!callbacks.size) {
        return;
      }
      this.send({
        type: 'subscribe',
        cameraId
      });
      this.send({
        type: 'request_state',
        cameraId
      });
    });
  }

  handleMessage(message) {
    console.log('📥 [SYNC-DEBUG] WebSocket message received:', {
      type: message.type,
      cameraId: message.cameraId,
      clientId: this.clientId,
      timestamp: new Date().toISOString()
    });
    
    switch (message.type) {
      case 'connected':
        this.clientId = message.clientId;
        console.log(`✅ [SYNC-DEBUG] CLIENT ID ASSIGNED: ${this.clientId}`, {
          message: 'Now can filter own updates',
          timestamp: new Date().toISOString()
        });
        break;

      case 'view_update':
        console.log(`📡 [SYNC-DEBUG] View update received for camera ${message.cameraId}`, {
          view: message.view,
          updatedBy: message.updatedBy,
          myClientId: this.clientId,
          willNotify: message.updatedBy !== this.clientId,
          listenersCount: this.listeners.get(message.cameraId)?.size || 0
        });
        this.notifyListeners(message.cameraId, message.view, message.updatedBy);
        break;

      case 'view_state':
        console.log(`📊 [SYNC-DEBUG] Initial state received for camera ${message.cameraId}`, {
          hasView: !!message.view,
          view: message.view,
          listenersCount: this.listeners.get(message.cameraId)?.size || 0
        });
        if (message.view) {
          this.notifyListeners(message.cameraId, message.view, null);
        }
        break;

      case 'pong':
        console.log('🫀 [SYNC-DEBUG] Heartbeat pong received');
        break;

      default:
        console.log('❓ [SYNC-DEBUG] Unknown message type:', message.type, message);
    }
  }

  notifyListeners(cameraId, view, updatedBy) {
    const cameraListeners = this.listeners.get(cameraId);
    console.log(`🔔 Notifying listeners for camera ${cameraId}:`, {
      listenersCount: cameraListeners ? cameraListeners.size : 0,
      hasListeners: !!cameraListeners,
      view: view
    });
    
    if (cameraListeners) {
      cameraListeners.forEach(callback => {
        try {
          console.log(`📞 Calling listener callback with view:`, view);
          callback(view, updatedBy);
          console.log(`✅ Listener callback completed successfully`);
        } catch (error) {
          console.error('❌ Error in view update listener:', error);
        }
      });
    } else {
      console.warn(`⚠️ No listeners registered for camera ${cameraId}`);
    }
  }

  subscribeToCameraView(cameraId, callback) {
    console.log(`📝 [SYNC-DEBUG] subscribeToCameraView called for camera ${cameraId}`, {
      wsState: this.ws?.readyState,
      wsStateText: ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'][this.ws?.readyState] || 'NO_WS',
      clientId: this.clientId,
      existingListeners: this.listeners.get(cameraId)?.size || 0,
      timestamp: new Date().toISOString()
    });
    
    if (!this.listeners.has(cameraId)) {
      this.listeners.set(cameraId, new Set());
    }
    
    this.listeners.get(cameraId).add(callback);
    this.connect().catch(error => {
      console.error('❌ [SYNC-DEBUG] Connection attempt failed during subscribe', error);
    });

    // Send subscribe message to server
    const subscribeResult = this.send({
      type: 'subscribe',
      cameraId: cameraId
    });
    console.log(`📤 [SYNC-DEBUG] Subscribe message sent: ${subscribeResult ? 'SUCCESS' : 'FAILED (WS NOT OPEN!)'}`);

    // Request current state
    const stateResult = this.send({
      type: 'request_state',
      cameraId: cameraId
    });
    console.log(`📤 [SYNC-DEBUG] State request sent: ${stateResult ? 'SUCCESS' : 'FAILED (WS NOT OPEN!)'}`);

    console.log(`✅ [SYNC-DEBUG] Subscribed to camera ${cameraId}`, {
      totalListeners: this.listeners.get(cameraId).size,
      allSubscribedCameras: Array.from(this.listeners.keys())
    });

    // Return unsubscribe function
    return () => {
      this.unsubscribeFromCameraView(cameraId, callback);
    };
  }

  unsubscribeFromCameraView(cameraId, callback) {
    const cameraListeners = this.listeners.get(cameraId);
    if (cameraListeners) {
      cameraListeners.delete(callback);
      
      // If no more listeners for this camera, unsubscribe from server
      if (cameraListeners.size === 0) {
        this.listeners.delete(cameraId);
        this.send({
          type: 'unsubscribe',
          cameraId: cameraId
        });
        console.log(`Unsubscribed from camera ${cameraId}`);
      }
    }
  }

  updateCameraView(cameraId, view) {
    this.send({
      type: 'view_update',
      cameraId: cameraId,
      view: view
    });
  }

  send(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log(`📤 [SYNC-DEBUG] Sending message:`, {
        type: message.type,
        cameraId: message.cameraId,
        wsState: 'OPEN',
        timestamp: new Date().toISOString()
      });
      this.ws.send(JSON.stringify(message));
      return true;
    } else {
      console.warn(`⚠️ [SYNC-DEBUG] WebSocket not open, queueing message`, {
        wsState: this.ws?.readyState,
        wsStateText: ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'][this.ws?.readyState] || 'NO_WS',
        messageType: message.type,
        cameraId: message.cameraId,
        queueLength: this.messageQueue.length,
        timestamp: new Date().toISOString()
      });
      this.messageQueue.push(message);
      return false;
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.stopHeartbeat();
    this.pendingConnectPromise = null;
    this.messageQueue = [];
    this.listeners.clear();
    this.clientId = null;
    console.log('Camera sync WebSocket disconnected');
  }

  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

// Export singleton instance
export const cameraViewSyncClient = new CameraViewSyncClient();

