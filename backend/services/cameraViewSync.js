import { WebSocketServer } from 'ws';

class CameraViewSyncService {
  constructor() {
    this.wss = null;
    this.cameraViews = new Map(); // Store current view state for each camera
    this.clients = new Map(); // Store connected clients and their subscriptions
  }

  initialize(server) {
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws/camera-sync',
      // Disable automatic client tracking for manual control
      clientTracking: true,
      // Disable per-message deflate for compatibility
      perMessageDeflate: false,
      // Maximum message size (10MB)
      maxPayload: 10 * 1024 * 1024,
      // Enable for ngrok compatibility - CRITICAL FOR CORS
      verifyClient: (info, callback) => {
        const origin = info.req.headers.origin || info.req.headers.host;
        console.log('🔍 WebSocket connection request from:', origin);
        console.log('📋 Request headers:', {
          origin: info.req.headers.origin,
          host: info.req.headers.host,
          'user-agent': info.req.headers['user-agent']
        });
        
        // Add CORS headers to the response
        const headers = {
          'Access-Control-Allow-Origin': origin || '*',
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, Upgrade, Connection, Sec-WebSocket-Key, Sec-WebSocket-Version, Sec-WebSocket-Protocol'
        };
        
        console.log('✅ Accepting connection with CORS headers');
        
        // Accept connection with custom headers
        callback(true, 200, 'OK', headers);
      },
      // Handle WebSocket handshake
      handleProtocols: (protocols, request) => {
        console.log('🔌 WebSocket protocols requested:', protocols);
        if (protocols && protocols.length > 0) {
          return protocols[0]; // Accept first protocol
        }
        return null;
      }
    });

    this.wss.on('connection', (ws, req) => {
      const origin = req.headers.origin || req.headers.host;
      const clientId = this.generateClientId();
      
      console.log(`✅ [SERVER-DEBUG] WebSocket connection established`, {
        origin,
        clientId,
        totalClients: this.clients.size + 1,
        timestamp: new Date().toISOString()
      });
      
      this.clients.set(clientId, { ws, subscribedCameras: new Set() });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          console.log(`📥 [SERVER-DEBUG] Message received from client ${clientId}`, {
            type: message.type,
            cameraId: message.cameraId,
            timestamp: new Date().toISOString()
          });
          this.handleMessage(clientId, message);
        } catch (error) {
          console.error(`❌ [SERVER-DEBUG] Error parsing WebSocket message from client ${clientId}:`, error);
        }
      });

      ws.on('close', () => {
        const client = this.clients.get(clientId);
        console.log(`🔌 [SERVER-DEBUG] Client ${clientId} disconnected`, {
          hadSubscriptions: client?.subscribedCameras.size || 0,
          subscriptions: Array.from(client?.subscribedCameras || []),
          remainingClients: this.clients.size - 1,
          timestamp: new Date().toISOString()
        });
        this.clients.delete(clientId);
      });

      ws.on('error', (error) => {
        console.error(`❌ [SERVER-DEBUG] WebSocket error for client ${clientId}:`, {
          message: error.message,
          code: error.code,
          timestamp: new Date().toISOString()
        });
      });

      // Send welcome message with current camera states
      console.log(`📤 [SERVER-DEBUG] Sending welcome message to client ${clientId}`);
      ws.send(JSON.stringify({
        type: 'connected',
        clientId: clientId,
        message: 'Connected to camera view sync service'
      }));
    });

    console.log('Camera View Sync WebSocket Server initialized');
  }

  handleMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'subscribe':
        // Subscribe to a camera's view updates
        this.handleSubscribe(clientId, message.cameraId);
        break;

      case 'unsubscribe':
        // Unsubscribe from a camera's view updates
        this.handleUnsubscribe(clientId, message.cameraId);
        break;

      case 'view_update':
        // Broadcast view update to all subscribed clients
        this.handleViewUpdate(clientId, message);
        break;

      case 'request_state':
        // Send current state of a camera
        this.handleStateRequest(clientId, message.cameraId);
        break;

      default:
        console.log(`Unknown message type: ${message.type}`);
    }
  }

  handleSubscribe(clientId, cameraId) {
    const client = this.clients.get(clientId);
    if (!client) {
      console.error(`❌ [SERVER-DEBUG] Cannot subscribe - client ${clientId} not found!`);
      return;
    }

    client.subscribedCameras.add(cameraId);
    const subscriberCount = this.getCameraSubscribersCount(cameraId);
    console.log(`✅ [SERVER-DEBUG] Client ${clientId} subscribed to camera ${cameraId}`, {
      totalSubscribers: subscriberCount,
      clientSubscriptions: Array.from(client.subscribedCameras),
      timestamp: new Date().toISOString()
    });

    // Send current view state if available
    const currentView = this.cameraViews.get(cameraId);
    if (currentView) {
      console.log(`📤 [SERVER-DEBUG] Sending current view state to client ${clientId}`, currentView);
      client.ws.send(JSON.stringify({
        type: 'view_state',
        cameraId: cameraId,
        view: currentView
      }));
    } else {
      console.log(`ℹ️ [SERVER-DEBUG] No existing view state for camera ${cameraId}`);
    }
  }

  handleUnsubscribe(clientId, cameraId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.subscribedCameras.delete(cameraId);
    console.log(`Client ${clientId} unsubscribed from camera ${cameraId}`);
  }

  handleViewUpdate(clientId, message) {
    const { cameraId, view } = message;

    console.log(`📥 [SERVER-DEBUG] View update received from client ${clientId} for camera ${cameraId}`, {
      view,
      totalSubscribers: this.getCameraSubscribersCount(cameraId),
      timestamp: new Date().toISOString()
    });

    // Update stored view state
    this.cameraViews.set(cameraId, {
      ...view,
      timestamp: Date.now(),
      updatedBy: clientId
    });

    // Broadcast to all subscribed clients except the sender
    this.broadcastToCamera(cameraId, {
      type: 'view_update',
      cameraId: cameraId,
      view: view,
      updatedBy: clientId
    }, clientId);

    console.log(`✅ [SERVER-DEBUG] View update processed for camera ${cameraId}`);
  }

  handleStateRequest(clientId, cameraId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    const currentView = this.cameraViews.get(cameraId);
    client.ws.send(JSON.stringify({
      type: 'view_state',
      cameraId: cameraId,
      view: currentView || null
    }));
  }

  broadcastToCamera(cameraId, message, excludeClientId = null) {
    let sentCount = 0;
    let skippedCount = 0;
    let notReadyCount = 0;
    
    console.log(`📡 [SERVER-DEBUG] Broadcasting to camera ${cameraId} subscribers`, {
      totalClients: this.clients.size,
      excludeClientId,
      messageType: message.type
    });
    
    this.clients.forEach((client, id) => {
      // Skip the sender and unsubscribed clients
      if (id === excludeClientId) {
        console.log(`⏭️ [SERVER-DEBUG] Skipping sender client ${id}`);
        skippedCount++;
        return;
      }
      
      if (!client.subscribedCameras.has(cameraId)) {
        console.log(`⏭️ [SERVER-DEBUG] Client ${id} not subscribed to camera ${cameraId}`);
        skippedCount++;
        return;
      }

      if (client.ws.readyState === 1) { // WebSocket.OPEN
        client.ws.send(JSON.stringify(message));
        sentCount++;
        console.log(`✅ [SERVER-DEBUG] Sent to client ${id}`);
      } else {
        console.log(`❌ [SERVER-DEBUG] Client ${id} WebSocket not ready (state: ${client.ws.readyState})`);
        notReadyCount++;
      }
    });

    console.log(`📊 [SERVER-DEBUG] Broadcast complete for camera ${cameraId}:`, {
      sent: sentCount,
      skipped: skippedCount,
      notReady: notReadyCount,
      total: this.clients.size
    });
    
    if (sentCount === 0 && this.getCameraSubscribersCount(cameraId) > 1) {
      console.warn(`⚠️ [SERVER-DEBUG] WARNING: No messages sent but ${this.getCameraSubscribersCount(cameraId)} clients subscribed!`);
    }
  }

  generateClientId() {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Get current view state for a camera
  getCameraView(cameraId) {
    return this.cameraViews.get(cameraId);
  }

  // Get all connected clients count
  getClientsCount() {
    return this.clients.size;
  }

  // Get subscribers count for a camera
  getCameraSubscribersCount(cameraId) {
    let count = 0;
    this.clients.forEach(client => {
      if (client.subscribedCameras.has(cameraId)) {
        count++;
      }
    });
    return count;
  }
}

// Export singleton instance
export const cameraViewSyncService = new CameraViewSyncService();

