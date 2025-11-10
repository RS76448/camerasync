import {
  TextField,
  Button,
  Box,
  Typography,
  CircularProgress,
} from "@mui/material";
import { useSelector } from "react-redux";
import { ArrowBack, PlayArrow as PlayIcon } from "@mui/icons-material";
import React, { useState, useEffect, useCallback, useMemo, memo } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../services/axiosConfig"; // Use configured axios
// import Camera360Wrapper from '../../components/Camera360Wrapper';
import Camera360Wrapper from "./Camera360Wrapper";
//import Recording from '../../components/recording';
//import {streamAPI} from '../../services/api';
const ThreeDViewer = memo(
  ({
    url = "rtsp://192.168.0.13:554/streaming",
    is_360_stream = true,
    cam_name = "1222221",
    camera_id = "1222221",
    startAngle = 20,
    endAngle = 180,
    rotationSpeed = 2,
  }) => {
    const [rtspUrl, setRtspUrl] = useState(
      "rtsp://kldemo.dyndns.org:8554/f0601526-b915-4a04-a47f-fcd741370116"
    );
    const [streamName, setStreamName] = useState(
      "f0601526-b915-4a04-a47f-fcd741370116"
    );
    const [webRTCUrl, setWebRTCUrl] = useState("");
    const [playbackType, setPlaybackType] = useState("webrtc");
    const [hlsUrl, setHLSUrl] = useState("");
    const [selectedCamera, setSelectedCamera] = useState({
      cameraName: "f0601526-b915-4a04-a47f-fcd741370116",
      stream_url:
        "rtsp://kldemo.dyndns.org:8554/f0601526-b915-4a04-a47f-fcd741370116",
      webrtcUrl: "",
      hlsUrl: "",
      mp4Url: "",
    });
    const [loader, setLoader] = useState(true); // Loader state for stream player
    const [isInitialized, setIsInitialized] = useState(false); // Flag to prevent multiple API calls
    const { name, type } = useSelector((state) => state.rtspUrl.rtspUrlSlice);
    const navigate = useNavigate();

    useEffect(() => {
      console.log(
        "🎬 ThreeDViewer: useEffect triggered, isInitialized:",
        isInitialized
      );
      if (!isInitialized) {
        console.log(
          "🎬 ThreeDViewer: First time initialization - calling handleSubmit"
        );
        handleSubmit();
        setIsInitialized(true);
        console.log(
          "🎬 ThreeDViewer: Initialization complete, isInitialized set to true"
        );
      } else {
        console.log(
          "🎬 ThreeDViewer: Already initialized - skipping handleSubmit"
        );
      }
    }, []); // Empty dependency array - only run once on mount

    // Memoized camera data transformation
    const getWebRTCCameraData = useCallback(
      (camera) => {
        if (!camera) return null;
        const streamData = camera.streams || camera.stream_urls;
        const streamname = "camera_" + name + "_" + camera_id;
        const webRTCCamera = {
          id: camera_id,
          playbackType: playbackType,
          name: streamname,
          streamname: streamname,
          webrtcUrl: camera.webrtcUrl,
          stream_url: camera.webrtcUrl,
          hlsUrl: camera.hlsUrl,
          mp4Url: camera.mp4Url,
          startAngle: startAngle,
          endAngle: endAngle,
          rotationSpeed: rotationSpeed,
          streams: {
            webrtc_url:
              camera.webrtcUrl ||
              (streamData && streamData.webrtc_url_1) ||
              null,
            rtsp_url: streamData ? streamData.rtsp_url : null,
            hls_url: camera.hlsUrl || null,
          },
          status: camera.status || 1,
          location: camera.location || camera.site || "Unknown Location",
        };
        return webRTCCamera;
      },
      [name, camera_id]
    );

    const handleSubmit = useCallback(async () => {
      // const hostname = "http://"+window.location.hostname+":5000";
      // const hostname = `${hostname}/api/mediaMTXStreamer/start-stream`
      if (!url?.trim() || !name?.trim()) {
        alert("Please fill in both RTSP URL and Stream Name");
        setLoader(false);
        return;
      }

      const payload = { rtspUrl: url, streamName: cam_name };

      try {
        setLoader(true);
        //const response =await streamAPI.startStream(payload);
        //console.log("response==>in three d viewer",response,".playback.webrtc",response.playback.webrtc,".playback.hls",response.playback.hls);
        let response = url.includes(".mp4")
          ? (() => {
              setLoader(false);
              setPlaybackType("mp4");
              return { mp4Url: url };
            })()
          : await axiosInstance.post(
              '/api/mediaMTXStreamer/start-stream',
              payload
            );
        setWebRTCUrl(response?.data?.playback?.webrtc);
        setHLSUrl(response?.data?.playback?.hls);

        setSelectedCamera({
          camera_id: camera_id,
          cameraName: name + "_" + camera_id,
          stream_url: url,
          webrtcUrl: response?.data?.playback?.webrtc,
          hlsUrl: response?.data?.playback?.hls,
          mp4Url: response.mp4Url,
        });

        console.log("selectedCamera==>in three d viewer", response);

        // Don't stop loader here - let the WebRTC adapter handle it
      } catch (error) {
        console.error("Error starting stream:", error);
        alert(
          "Failed to start stream. Please check your RTSP URL and try again."
        );
        // Stop loader even on error
        setLoader(false);
      } finally {
        // setLoader(false);
        // Loading state management is handled by the loader state
      }
    }, [url, name, camera_id]); // Removed loader from dependencies

    // Memoized navigation handler
    const handleBackNavigation = useCallback(() => {
      navigate("/camera-management/camera");
    }, [navigate]);

    // Memoized camera data
    const cameraData = useMemo(
      () => getWebRTCCameraData(selectedCamera),
      [selectedCamera, getWebRTCCameraData]
    );

    // Memoized container styles
    const containerStyles = useMemo(
      () => ({
        minHeight: "calc(100vh - 80px - 4rem)",
        display: "flex",
        flexDirection: "column",
        padding: "0px",
        height: "100%",
      }),
      []
    );

    // Memoized box styles
    const boxStyles = useMemo(
      () => ({
        width: "100%",
        height: "100%",
        minHeight: "400px",
        position: "relative",
      }),
      []
    );

    // Memoized loader styles
    const loaderStyles = useMemo(
      () => ({
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 1)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        backdropFilter: "blur(4px)",
      }),
      []
    );

    return (
      <div className="permissions-page" style={containerStyles}>
        {/* 
            <div className="page-filters">
                <div className="search-container" style={{ maxWidth: 600 }}>
                    <TextField
                        fullWidth
                        label="RTSP URL"
                        value={rtspUrl}
                        onChange={(e) => setRtspUrl(e.target.value)}
                        placeholder="rtsp://your-server:port/stream"
                    />
                </div>
                <TextField
                    label="Stream Name"
                    value={streamName}
                    onChange={(e) => setStreamName(e.target.value)}
                    placeholder="Enter a name for this stream"
                />
            </div> */}

        {/* <div style={{
                background: 'white',
                // borderRadius: '12px',
                // boxShadow: '0 1px 3px 0 rgba(230, 220, 220, 0.1)',
                // border: '1px solid #e5e7eb',
                padding: 0,
                overflow: 'visible',
                display: 'flex',
                flex: 1
            }}> */}
        <Box sx={boxStyles}>
          {/* Loader Overlay */}
          {loader && (
            <Box sx={loaderStyles}>
              <CircularProgress
                size={60}
                thickness={4}
                sx={{
                  color: "#00d4ff",
                  marginBottom: 2,
                }}
              />
              <Typography
                variant="h6"
                sx={{
                  color: "white",
                  fontWeight: 500,
                  textAlign: "center",
                }}
              >
                Initializing Stream...
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "rgba(255, 255, 255, 0.7)",
                  textAlign: "center",
                  marginTop: 1,
                }}
              >
                Connecting to camera and preparing video player
              </Typography>
            </Box>
          )}

          {/* <Recording selectedCamera={selectedCamera} /> */}
          <Camera360Wrapper
            playbackType={playbackType}
            selectedCamera={selectedCamera}
            camera={cameraData}
            showControls={true}
            className="w-full h-full"
            cameraType={type}
            setLoader={setLoader}
            is_360_stream={is_360_stream}
          />
        </Box>
        {/* </div> */}
      </div>
    );
  }
);

ThreeDViewer.displayName = "ThreeDViewer";

export default ThreeDViewer;
