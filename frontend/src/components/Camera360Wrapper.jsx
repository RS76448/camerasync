import React, {
  forwardRef,
  useRef,
  useImperativeHandle,
  useState,
  useEffect,
  useMemo,
  useCallback,
  memo,
} from "react";
import { Camera360 } from "./camera360/ui/Camera360";
import "./camera360/ui/styles.css";
import { duration } from "@mui/material";

// Memoized CameraInfoOverlay component to prevent unnecessary re-renders
const CameraInfoOverlay = memo(({ isHovered, cameraName }) => {
  const overlayStyles = useMemo(
    () => ({
      position: "absolute",
      top: "12px",
      left: "12px",
      background: "rgba(0,0,0,0.7)",
      color: "white",
      padding: "8px 12px",
      borderRadius: "8px",
      backdropFilter: "blur(8px)",
      border: "1px solid rgba(255,255,255,0.1)",
      zIndex: 1000,
      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
      opacity: isHovered ? 1 : 0,
      transform: isHovered ? "translateY(0)" : "translateY(-8px)",
      transition: "all 0.3s ease",
      fontSize: "13px",
      fontWeight: "500",
    }),
    [isHovered]
  );

  const statusDotStyles = useMemo(
    () => ({
      width: "8px",
      height: "8px",
      background: "#10b981",
      borderRadius: "50%",
      animation: "pulse 2s infinite",
    }),
    []
  );

  const titleStyles = useMemo(
    () => ({
      fontWeight: "600",
      fontSize: "14px",
      marginBottom: "2px",
    }),
    []
  );

  const subtitleStyles = useMemo(
    () => ({
      fontSize: "12px",
      opacity: 0.8,
      color: "#a1a1aa",
    }),
    []
  );

  return (
    <div
      className={`camera-info-overlay ${isHovered ? "visible" : "hidden"}`}
      style={overlayStyles}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div style={statusDotStyles}></div>
        <div>
          <div style={titleStyles}>{cameraName}</div>
          <div style={subtitleStyles}>360° Live Stream</div>
        </div>
      </div>
    </div>
  );
});

CameraInfoOverlay.displayName = "CameraInfoOverlay";

/**
 * Wrapper component that adapts the Camera360 component for use in the AI surveillance system
 */
const Camera360Wrapper = forwardRef(
  (
    {
      playbackType,
      camera,
      showControls = true,
      className = "",
      selectedCamera,
      cameraType,
      setLoader,
      onRotationEnd,
      is_360_stream,
      patrol,
      patrolPlaying

    },
    ref
  ) => {
    const camera360Ref = useRef(null);
    const [isHovered, setIsHovered] = useState(false);
    const hoverTimeoutRef = useRef(null);

    // Cleanup timeout on unmount
    useEffect(() => {
      return () => {
        if (hoverTimeoutRef.current) {
          clearTimeout(hoverTimeoutRef.current);
        }
      };
    }, []);

    // Memoized methods to prevent recreation on every render
    const handleTakeSnapshot = useCallback(() => {
      return camera360Ref.current?.takeSnapshot();
    }, []);

    const handlePlay = useCallback(() => {
      return camera360Ref.current?.play();
    }, []);

    const handlePause = useCallback(() => {
      return camera360Ref.current?.pause();
    }, []);

    const handleSetView = useCallback((view) => {
      return camera360Ref.current?.setView(view);
    }, []);

    const handleGoToTime = useCallback((time) => {
      return camera360Ref.current?.goToTime(time);
    }, []);

    // Define missing event handlers
    const handleEvent = useCallback((event) => {
      // Handle events from Camera360 component
    }, []);

    const handleError = useCallback((error) => {
      console.error("Camera360 error:", error);
    }, []);

    // Define view presets
    const viewPresets = useMemo(
      () => [
        { name: "Front", yaw: 0, pitch: 0, fov: 75 },
        { name: "Back", yaw: 180, pitch: 0, fov: 75 },
        { name: "Left", yaw: -90, pitch: 0, fov: 75 },
        { name: "Right", yaw: 90, pitch: 0, fov: 75 },
        { name: "Top", yaw: 0, pitch: -90, fov: 75 },
        { name: "Bottom", yaw: 0, pitch: 90, fov: 75 },
      ],
      []
    );

    // Expose Camera360 methods through the wrapper ref
    useImperativeHandle(
      ref,
      () => ({
        takeSnapshot: handleTakeSnapshot,
        play: handlePlay,
        pause: handlePause,
        setView: handleSetView,
        goToTime: handleGoToTime,
      }),
      [
        handleTakeSnapshot,
        handlePlay,
        handlePause,
        handleSetView,
        handleGoToTime,
      ]
    );

    // Extract stream URL from camera object (compatible with existing structure)
    const getStreamUrl = () => {
      const hlsurl = camera?.hlsUrl;
      const webrtcUrl = camera?.webrtcUrl;
      const mp4Url = camera?.mp4Url;
      if (playbackType === "hls") {
        return hlsurl;
      } else if (playbackType === "webrtc") {
        return webrtcUrl;
      } else if (playbackType === "mp4") {
        return mp4Url;
      }
      return null;
    };

    const streamUrl = getStreamUrl();

    // Determine stream type based on URL
    const getStreamType = (url) => {
      // Ensure url is a string and not null/undefined
      if (!url || typeof url !== "string") {
        console.warn("getStreamType: Invalid URL provided:", url);
        return "webrtc"; // Default fallback
      }

      if (url.includes("/whep") || url.includes("webrtc")) {
        return "webrtc";
      } else if (url.includes(".m3u8")) {
        return "hls";
      } else if (url.includes("rtsp://")) {
        return "rtsp-webrtc";
      } else if (url.includes(".mp4")) {
        return "mp4";
      } else {
        return "hls"; // Default fallback
      }
    };

    const streamType = getStreamType(streamUrl);

    // Determine default view mode based on camera type
    const getDefaultViewMode = () => {
      if (is_360_stream) {
        return "bubble"; // Single view for 360-degree and 85-degree cameras
      }
      return "flat"; // Flat view for all other camera types
    };

    const defaultViewMode = getDefaultViewMode();

    // Memoized Camera360 props to prevent recreation on every render
    const camera360Props = useMemo(
      () => ({
        setLoader: setLoader,
        onAttachComplete: () => setLoader(false),
        cameraId: camera?.id || "unknown",
        cameraType: cameraType, // Pass camera type to Camera360 component
        source: {
          live: {
            type: playbackType,
            url: streamUrl,
            // For RTSP-WebRTC, we might need additional config
            ...(streamType === "rtsp-webrtc" && {
              rtspUrl: streamUrl,
              serverUrl: "http://localhost:8889", // MediaMTX WebRTC server
              streamId: camera?.streamname || camera?.id,
            }),
            ...(streamType === "webrtc" &&
              {
                // Additional WebRTC configuration if needed
              }),
            ...(streamType === "hls" && {
              playlistUrl: streamUrl, // HLS adapter expects playlistUrl
            }),
          },
          vod:
            streamType === "mp4"
              ? {
                  type: "mp4",
                  url: streamUrl,
                }
              : undefined,
        },
        ui: {
          theme: "dark", // Match AI surveillance theme
          controls: {
            timeline: false, // Hide for live streams
            speed: false,
            snapshot: showControls,
            presets: true,
            fullscreen: showControls,
            ptz: true,
            mode: true, // Enable mode switching controls
          },
          pip: {
            enabled: showControls,
            miniWindow: { enabled: true, size: 200 },
          },
        },
        initialView: {
          mode: defaultViewMode, // Set default view mode based on camera type
          yaw: 0,
          pitch: 0,
          fov: 75,
        },
        viewPresets,
        className,
        onEvent: handleEvent,
        onError: handleError,
        performance: {
          quality: "medium",
          maxFps: 30,
          useRVFC: true,
        },
        accessibility: {
          ariaLabel: `Camera feed for ${camera?.name || camera?.id}`,
        },
        is_360_stream: is_360_stream,
        startAngle: camera?.startAngle,
        endAngle: camera?.endAngle,
        duration: camera?.duration,
        rotationSpeed: 10 || camera?.rotationSpeed,
        onRotationEnd: onRotationEnd,
        patrol:patrol,
        patrolPlaying:patrolPlaying
      }),
      [
        camera?.id,
        camera?.streamname,
        camera?.name,
        streamType,
        streamUrl,
        showControls,
        className,
        viewPresets,
        handleEvent,
        handleError,
        defaultViewMode,
        cameraType,
      ]
    );

    // Memoized mouse event handlers with debouncing
    const handleMouseEnter = useCallback(() => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
      setIsHovered(true);
    }, []);

    const handleMouseLeave = useCallback(() => {
      hoverTimeoutRef.current = setTimeout(() => {
        setIsHovered(false);
      }, 1000); // 1 second delay before hiding controls (YouTube-style)
    }, []);

    // Memoized container styles to prevent recreation
    const containerStyles = useMemo(
      () => ({
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: "100%",
        background: "#000",
        borderRadius: "12px",
        overflow: "hidden",
        boxShadow: "0 4px 20px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.2)",
        border: "1px solid rgba(255,255,255,0.08)",
        margin: 0,
        padding: 0,
        display: "flex",
        flexDirection: "column",
      }),
      []
    );

    // NOW WE CAN DO CONDITIONAL RETURNS AFTER ALL HOOKS ARE CALLED

    // Return early if no camera data
    if (!camera) {
      console.warn("Camera360Wrapper: No camera data provided");
      return (
        <div
          className={`relative w-full h-full bg-black rounded-lg overflow-hidden flex items-center justify-center ${className}`}
        >
          <div className="text-center text-gray-400">
            <div className="text-sm">No Camera Data</div>
          </div>
        </div>
      );
    }

    if (!streamUrl) {
      return (
        <div
          className={`relative w-full h-full bg-black rounded-lg overflow-hidden flex items-center justify-center ${className}`}
        >
          <div className="text-center text-gray-400">
            <div className="text-sm">No Stream URL Available</div>
            <div className="text-xs mt-1">
              Configure stream URL in camera settings
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`camera-360-wrapper ${className}`}
        style={containerStyles}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <Camera360
          ref={camera360Ref}
          {...camera360Props}
          isHovered={isHovered}
        />

        {/* Enhanced Camera Info Overlay - Show on hover */}
        {showControls && (
          <CameraInfoOverlay
            isHovered={isHovered}
            cameraName={camera.name || camera.id}
          />
        )}
      </div>
    );
  }
);

Camera360Wrapper.displayName = "Camera360Wrapper";

// Export memoized component for better performance
export default memo(Camera360Wrapper);
