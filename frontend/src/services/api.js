// RTSP Streaming API service for ThreeDViewer
import axiosInstance, { hostname } from "../services/axiosConfig"; // Use configured axios
export const streamAPI = {
  startStream: async (payload) => {
    console.log('RTSP API: Starting stream with payload:', payload);
    // const hostname = "emory-unhit-proceedingly.ngrok-free.dev";
    // const hostname = "https://localhost:5000";
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Extract RTSP URL from payload
    const rtspUrl = payload.rtspUrl || 'rtsp://admin:Dxb@5253@192.168.0.10:554/Streaming/Channels/101';
    const streamName = payload.streamName || 'camera_stream';
    
    // Clean up stream name to avoid special characters
    const cleanStreamName = streamName.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
    
    // Return RTSP streaming configuration
    return {
      playback: {
        // RTSP URL for direct streaming
        rtsp: rtspUrl,
        // WebSocket endpoint for RTSP streaming server
        websocket: `ws://${hostname}`,
        // Fallback MP4 for testing
        mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        fallbackMp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
      },
      status: 'success',
      streamId: cleanStreamName,
      rtspUrl: rtspUrl
    };
  }
};
