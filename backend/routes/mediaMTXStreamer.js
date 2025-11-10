import express from 'express';
import MediaMTXStreamer from '../controllers/mediaMTXStreamer.js';

const mediaMTXStreamerRouter = express.Router();

// RTSP streaming endpoints
mediaMTXStreamerRouter.post('/start-stream', MediaMTXStreamer.startStream);//for rstp stream

// HTTP/HTTPS video streaming endpoints (AWS S3, CloudFront, etc.)
mediaMTXStreamerRouter.post('/stream-video', MediaMTXStreamer.streamVideoFromUrl); //for http/https stream like stored videos

// Stream management endpoints
mediaMTXStreamerRouter.post('/stop-stream', MediaMTXStreamer.stopStream); //for stop stream rstp
mediaMTXStreamerRouter.post('/restart-stream', MediaMTXStreamer.restartStream);
mediaMTXStreamerRouter.post('/get-stream-status', MediaMTXStreamer.getStreamStatus); //for get stream status rstp
mediaMTXStreamerRouter.post('/get-stream-list', MediaMTXStreamer.getStreamList); //for get stream list rstp

// RTSP URL checking endpoint
mediaMTXStreamerRouter.post('/check-rtsp', async (req, res) => {
    try {
        const { rtspUrl } = req.body;
        if (!rtspUrl) {
            return res.status(400).json({ error: "Missing rtspUrl" });
        }
        
        const streamer = new MediaMTXStreamer();
        const status = await streamer.checkRtspUrl(rtspUrl);
        res.json(status);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

mediaMTXStreamerRouter.post("/heartbeat", MediaMTXStreamer.heartbeat);
export default mediaMTXStreamerRouter;

