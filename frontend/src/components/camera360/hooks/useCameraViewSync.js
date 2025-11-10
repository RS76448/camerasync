import { useEffect, useRef, useState } from 'react';
import { cameraViewSyncClient } from '../../../services/cameraViewSync';

/**
 * Custom hook for synchronizing camera view across multiple clients
 * @param {string} cameraId - Unique identifier for the camera
 * @param {object} localView - Current local view state {yaw, pitch, fov}
 * @param {function} setView - Function to update the local view state
 * @param {boolean} enableSync - Whether to enable synchronization (default: true)
 * @param {number} throttleMs - Throttle time for sending updates (default: 100ms)
 */
export function useCameraViewSync(cameraId, localView, setView, enableSync = true, throttleMs = 100) {
  const [isConnected, setIsConnected] = useState(false);
  const [syncedClients, setSyncedClients] = useState(0);
  const lastSentView = useRef(null);
  const throttleTimer = useRef(null);
  const isUpdatingFromRemote = useRef(false);

  // Connect to WebSocket
  useEffect(() => {
    console.log(`🎣 [HOOK-DEBUG] Connection useEffect triggered`, {
      enableSync,
      cameraId,
      shouldConnect: !!(enableSync && cameraId),
      timestamp: new Date().toISOString()
    });
    
    if (!enableSync || !cameraId) {
      console.log(`⏭️ [HOOK-DEBUG] Skipping connection - enableSync: ${enableSync}, cameraId: ${cameraId}`);
      return;
    }

    let mounted = true;

    const connectAndSubscribe = async () => {
      console.log(`🔌 [HOOK-DEBUG] Starting connection for camera ${cameraId}`);
      try {
        await cameraViewSyncClient.connect();
        
        if (!mounted) {
          console.log(`⚠️ [HOOK-DEBUG] Component unmounted, skipping state update`);
          return;
        }
        
        setIsConnected(true);
        console.log(`✅ [HOOK-DEBUG] Connected to camera view sync for camera ${cameraId}`, {
          wsConnected: cameraViewSyncClient.isConnected(),
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error(`❌ [HOOK-DEBUG] Failed to connect to camera view sync for camera ${cameraId}:`, error);
        setIsConnected(false);
      }
    };

    connectAndSubscribe();

    return () => {
      console.log(`🧹 [HOOK-DEBUG] Connection useEffect cleanup for camera ${cameraId}`);
      mounted = false;
    };
  }, [cameraId, enableSync]);

  // Subscribe to camera view updates
  useEffect(() => {
    console.log(`🎣 [HOOK-DEBUG] Subscription useEffect triggered`, {
      enableSync,
      cameraId,
      isConnected,
      shouldSubscribe: !!(enableSync && cameraId && isConnected),
      timestamp: new Date().toISOString()
    });
    
    if (!enableSync || !cameraId || !isConnected) {
      console.log(`⏸️ [HOOK-DEBUG] Sync subscription skipped for camera ${cameraId}:`, { 
        enableSync, 
        cameraId, 
        isConnected,
        reason: !enableSync ? 'sync disabled' : !cameraId ? 'no cameraId' : 'not connected'
      });
      return;
    }

    console.log(`🎯 [HOOK-DEBUG] Subscribing to camera ${cameraId} view updates`);

    const handleRemoteViewUpdate = (view, updatedBy) => {
      console.log(`📨 [HOOK-DEBUG] handleRemoteViewUpdate called for camera ${cameraId}`, { 
        view, 
        updatedBy, 
        myClientId: cameraViewSyncClient.clientId,
        isFromSelf: updatedBy === cameraViewSyncClient.clientId,
        timestamp: new Date().toISOString()
      });
      
      // Don't update if this client sent the update
      if (updatedBy === cameraViewSyncClient.clientId) {
        console.log(`⏭️ [HOOK-DEBUG] Skipping update - came from this client (${updatedBy})`);
        return;
      }

      console.log(`✨ [HOOK-DEBUG] Applying remote view update for camera ${cameraId}:`, view);
      
      // Set flag to prevent sending this update back
      isUpdatingFromRemote.current = true;
      console.log(`🔒 [HOOK-DEBUG] Remote update flag SET (will block local sends for 50ms)`);
      
      setView((currentView) => {
        const newView = {
          ...currentView,
          yaw: view.yaw ?? currentView.yaw,
          pitch: view.pitch ?? currentView.pitch,
          fov: view.fov ?? currentView.fov
        };
        console.log(`🎨 [HOOK-DEBUG] View state updated:`, { 
          from: currentView, 
          to: newView,
          changes: {
            yaw: currentView.yaw !== newView.yaw,
            pitch: currentView.pitch !== newView.pitch,
            fov: currentView.fov !== newView.fov
          }
        });
        return newView;
      });

      // Reset flag after a short delay
      setTimeout(() => {
        isUpdatingFromRemote.current = false;
        console.log(`🔓 [HOOK-DEBUG] Remote update flag CLEARED (local sends now allowed)`);
      }, 50);
    };

    const unsubscribe = cameraViewSyncClient.subscribeToCameraView(
      cameraId,
      handleRemoteViewUpdate
    );

    console.log(`✅ [HOOK-DEBUG] Successfully subscribed to camera ${cameraId}`);

    return () => {
      console.log(`🔌 [HOOK-DEBUG] Unsubscribing from camera ${cameraId}`);
      unsubscribe();
    };
  }, [cameraId, enableSync, isConnected, setView]);

  // Send local view updates to other clients (throttled)
  useEffect(() => {
    console.log(`🎣 [HOOK-DEBUG] Send update useEffect triggered`, {
      enableSync,
      cameraId,
      isConnected,
      hasLocalView: !!localView,
      isUpdatingFromRemote: isUpdatingFromRemote.current,
      timestamp: new Date().toISOString()
    });
    
    if (!enableSync || !cameraId || !isConnected || !localView) {
      console.log(`⏭️ [HOOK-DEBUG] Not sending - conditions not met`, {
        enableSync,
        cameraId: !!cameraId,
        isConnected,
        hasLocalView: !!localView
      });
      return;
    }
    
    // Don't send if we're updating from a remote source
    if (isUpdatingFromRemote.current) {
      console.log(`🚫 [HOOK-DEBUG] BLOCKED - Not sending update (currently updating from remote)`);
      return;
    }

    // Check if view actually changed
    const viewChanged = !lastSentView.current || 
      lastSentView.current.yaw !== localView.yaw ||
      lastSentView.current.pitch !== localView.pitch ||
      lastSentView.current.fov !== localView.fov;

    if (!viewChanged) {
      console.log(`⏭️ [HOOK-DEBUG] View unchanged, skipping send`);
      return;
    }

    console.log(`📤 [HOOK-DEBUG] Local view changed for camera ${cameraId}, scheduling send in ${throttleMs}ms:`, {
      localView,
      lastSent: lastSentView.current,
      timestamp: new Date().toISOString()
    });

    // Throttle updates
    if (throttleTimer.current) {
      console.log(`⏱️ [HOOK-DEBUG] Clearing previous throttle timer`);
      clearTimeout(throttleTimer.current);
    }

    throttleTimer.current = setTimeout(() => {
      const viewToSend = {
        yaw: localView.yaw,
        pitch: localView.pitch,
        fov: localView.fov
      };

      console.log(`📡 [HOOK-DEBUG] Sending view update for camera ${cameraId}:`, {
        viewToSend,
        wsConnected: cameraViewSyncClient.isConnected(),
        timestamp: new Date().toISOString()
      });
      cameraViewSyncClient.updateCameraView(cameraId, viewToSend);
      lastSentView.current = viewToSend;
      console.log(`✅ [HOOK-DEBUG] View update sent for camera ${cameraId}`);
    }, throttleMs);

    return () => {
      if (throttleTimer.current) {
        console.log(`🧹 [HOOK-DEBUG] Cleaning up throttle timer`);
        clearTimeout(throttleTimer.current);
      }
    };
  }, [cameraId, localView, enableSync, isConnected, throttleMs]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (throttleTimer.current) {
        clearTimeout(throttleTimer.current);
      }
    };
  }, []);

  return {
    isConnected,
    syncedClients,
    isSyncing: isConnected && enableSync
  };
}

