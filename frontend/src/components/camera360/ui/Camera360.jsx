import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { createHlsAdapter } from "../adapters/hls";
import { createWebrtcAdapter } from "../adapters/webrtc";
import { createRTSPWebRTCVideoAdapter } from "../adapters/rtsp-webrtc-video";
import { usePanZoom } from "../hooks/usePanZoom";
import { useCameraViewSync } from "../hooks/useCameraViewSync";
import { SingleView } from "./layouts/SingleView";
import { QuadView } from "./layouts/QuadView";
import { FlatView } from "./layouts/FlatView";
import { Timeline } from "./Timeline";
import { Controls } from "./Controls";
import { PTZControls } from "./PTZControls";
import { MiniMap } from "./MiniMap";
import { PiPOverlay } from "./PiPOverlay";
import "./styles.css";
import { PatrolSingleView } from "./layouts/PatrolSingleView";

function makeAdapter(props) {
  console.log("props==>in makeAdapter", props);
  if (props.source.live?.type === "webrtc")
    return createWebrtcAdapter(props.source.live);
  if (props.source.live?.type === "rtsp-webrtc")
    return createRTSPWebRTCVideoAdapter(props.source.live);
  if (props.source.live?.type === "hls" || props.source.vod?.type === "hls")
    return createHlsAdapter(props.source.live ?? props.source.vod);
  if (props.source.vod?.type === "mp4") {
    let video = null;
    const url = props.source.vod?.url || props.source.live?.url || "";
    const is360 = url.toLowerCase().includes("360"); // auto detect

    return {
      name: "mp4",
      is360, // 👈 add this property
      async attach(v) {
        video = v;
        console.log("MP4 Adapter: Attaching video", url);

        try {
          video.muted = false;
          video.controls = false; // Use custom controls
          video.preload = "auto"; // Preload entire video for faster playback
          video.playsInline = true;
          video.crossOrigin = "anonymous";
          video.src = url;
          video.load();

          // Wait for loadedmetadata instead of canplay for faster startup
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(new Error("MP4 load timeout")),
              5000
            );
            const handleLoadedMetadata = () => {
              clearTimeout(timeout);
              v.removeEventListener("loadedmetadata", handleLoadedMetadata);
              v.removeEventListener("error", handleError);
              resolve();
            };
            const handleError = (e) => {
              clearTimeout(timeout);
              v.removeEventListener("loadedmetadata", handleLoadedMetadata);
              v.removeEventListener("error", handleError);
              reject(new Error(`Failed to load: ${url}`));
            };
            v.addEventListener("loadedmetadata", handleLoadedMetadata);
            v.addEventListener("error", handleError);
          });

          try {
            await video.play();
          } catch (err) {
            console.warn("Autoplay prevented:", err);
          }
        } catch (error) {
          console.error("MP4 Adapter error:", error);
          props.onError?.({
            code: "MP4_ATTACH_ERROR",
            message: `Failed to attach MP4: ${error.message}`,
          });
          throw error;
        }
      },
      async detach() {
        if (!video) return;
        video.pause();
        video.removeAttribute("src");
        video.load();
        video = null;
      },
      async play() {
        if (video) await video.play();
      },
      async pause() {
        video?.pause();
      },
    };
  }
  return null;
}

export const Camera360 = forwardRef(function Camera360(props, ref) {
  const videoRef = useRef(null);
  const handleRef = useRef(null);

  const adapter = useMemo(() => makeAdapter(props), [props]);
  const defaultMode = props.initialView?.mode ?? "bubble";

  // Determine initial video format based on camera type
  const getInitialVideoFormat = () => {
    if (props.is_360_stream) {
      return "360"; // 360-degree view for 360-degree and 85-degree cameras
    }
    return "flat"; // Flat view for all other camera types
  };


  const { view, setView, bind } = usePanZoom({
    yaw: props.initialView?.yaw ?? 0,
    pitch: props.initialView?.pitch ?? 0,
    fov: props.initialView?.fov ?? 110,
  });

  const [mode, setMode] = useState(defaultMode);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(null);
  const [speed, setSpeed] = useState(1);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [caps, setCaps] = useState({ ptz: false });
  const [pipPreset, setPipPreset] = useState(null);
  const [quadZoom, setQuadZoom] = useState(90);
  const [videoFormat, setVideoFormat] = useState(getInitialVideoFormat());
 
  // Enable camera view synchronization across clients
  // Sync enabled for live streams (including patrol views)
  const enableSync = props.enableSync !== false && props.source?.live;
  const { isConnected, isSyncing } = useCameraViewSync(
    props.cameraId,
    view,
    setView,
    enableSync,
    100 // throttle in milliseconds
  );
  
  // Log sync status for debugging
  useEffect(() => {
    console.log(`🔄 Camera ${props.cameraId} Sync Status:`, {
      enableSync,
      isConnected,
      isSyncing,
      patrol: props.patrol,
      hasLiveSource: !!props.source?.live
    });
  }, [props.cameraId, enableSync, isConnected, isSyncing, props.patrol, props.source?.live]);

  const presets = props.viewPresets ?? [
    { id: "front", label: "Front", yaw: 0, pitch: 0 },
    { id: "left", label: "Left", yaw: -90, pitch: 0 },
    { id: "right", label: "Right", yaw: 90, pitch: 0 },
    { id: "back", label: "Back", yaw: 180, pitch: 0 },
  ];

  useEffect(() => {
    (async () => {
      if (props.controlApi?.capabilities) {
        try {
          setCaps(await props.controlApi.capabilities());
        } catch {}
      }
    })();
  }, [props.controlApi?.capabilities]);

  useEffect(() => {
    if (!adapter || !videoRef.current) return;
    let disposed = false;
    const videoEl = videoRef.current;

    console.log(
      "🎥 Attaching adapter:",
      adapter.name,
      "to video element",
      adapter
    );

    adapter
      .attach(videoEl)
      .then(() => {
        console.log("📡 Adapter attached, readyState:", videoEl?.readyState);
        if (disposed) return;

        // ✅ Video event listeners
        const handlePlaying = () => {
          console.log("✅ Video is now showing — stop loader");
          props.setLoader(false);
          setPlaying(true);
          props.onEvent?.({ type: "play" });
        };

        const handleCanPlay = () => {
          console.log("ℹ️ Video can play soon");
        };

        const handleError = (err) => {
          console.error("❌ Video error:", err);
          props.setLoader(false);
          setError("Video playback error");
          props.onError?.({
            code: "VIDEO_ERROR",
            message: String(err?.message || err),
          });
        };

        // Attach listeners
        videoEl.addEventListener("playing", handlePlaying);
        videoEl.addEventListener("canplay", handleCanPlay);
        videoEl.addEventListener("error", handleError);

        // Cleanup on detach
        return () => {
          videoEl.removeEventListener("playing", handlePlaying);
          videoEl.removeEventListener("canplay", handleCanPlay);
          videoEl.removeEventListener("error", handleError);
        };
      })
      .catch((e) => {
        console.error("❌ Adapter attachment failed:", e);
        props.setLoader(false);
        setError(e?.message || "Failed to attach stream");
        props.onError?.({
          code: e?.code || "ATTACH_FAILED",
          message: String(e?.message || e),
        });
      });

    // Cleanup when effect re-runs or component unmounts
    return () => {
      disposed = true;
      adapter.detach();
    };
  }, [adapter]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onLoaded = () => {
      console.log(
        "Video metadata loaded, duration:",
        v.duration,
        "videoWidth:",
        v.videoWidth,
        "videoHeight:",
        v.videoHeight
      );
      setDuration(isFinite(v.duration) ? v.duration : 0);
    };
    const onTime = () => setCurrent(v.currentTime || 0);
    const onError = (e) => {
      console.error("Video error:", e, "error code:", v.error?.code);
    };
    const onCanPlay = () => {
      console.log("Video can play, ready state:", v.readyState);
    };
    v.addEventListener("loadedmetadata", onLoaded);
    v.addEventListener("durationchange", onLoaded);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("error", onError);
    v.addEventListener("canplay", onCanPlay);
    return () => {
      v.removeEventListener("loadedmetadata", onLoaded);
      v.removeEventListener("durationchange", onLoaded);
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("error", onError);
      v.removeEventListener("canplay", onCanPlay);
    };
  }, []);

  // Expose handle
  useImperativeHandle(ref, () => handleRef.current);

  // Fill handleRef
  handleRef.current = {
    setView: (v) => setView((cur) => ({ ...cur, ...v })),
    goToTime: (t) => {
      const v = videoRef.current;
      if (!v) return;
      const x = t instanceof Date ? t.getTime() / 1000 : t;
      v.currentTime = x;
      props.onEvent?.({ type: "seek", to: x });
    },
    takeSnapshot: async () => {
      const v = videoRef.current;
      if (!v) return;

      const c = document.createElement("canvas");
      c.width = v.videoWidth;
      c.height = v.videoHeight;

      const ctx = c.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(v, 0, 0);

      c.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = `snapshot-${Date.now()}.png`;
        document.body.appendChild(a);
        a.style.display = "none";

        a.click();

        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, "image/png");
    },
    play: () => videoRef.current?.play(),
    pause: () => videoRef.current?.pause(),
  };

  const toggleBrowserPiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture?.();
      return;
    }
    try {
      await v.requestPictureInPicture?.();
    } catch {}
  };

  const theme = props.ui?.theme ?? "auto";
  const showMini = props.ui?.miniMap?.enabled ?? true;
  const showBrowserPipBtn = props.ui?.pip?.enabled ?? true;
  const showPTZ = mode === "bubble" && videoFormat === "360";

  const onPinFromQuad = (p) => {
    if (!(props.ui?.pip?.miniWindow?.enabled ?? true)) return;
    setPipPreset(p);
  };

  // PTZ movement handler
  const handlePTZMove = (pan, tilt, zoom) => {
    const panSpeed = 10;
    const tiltSpeed = 10;
    const zoomSpeed = 5;

    setView((currentView) => ({
      ...currentView,
      yaw: currentView.yaw + pan * panSpeed,
      pitch: Math.max(-90, Math.min(90, currentView.pitch + tilt * tiltSpeed)),
      fov: Math.max(10, Math.min(120, currentView.fov - zoom * zoomSpeed)),
    }));
  };

  const handlePTZStop = () => {
    setView((currentView) => ({
      ...currentView,
      yaw: 0,
      pitch: 0,
      fov: 75,
    }));
  };

  const handlePTZPreset = (preset) => {
    setView((currentView) => ({
      ...currentView,
      yaw: preset.yaw,
      pitch: preset.pitch,
      fov: preset.fov ?? currentView.fov,
    }));
  };

  return (
    <div
      className={`cam360-root theme-${theme} ${props.className ?? ""}`}
      style={props.style}
      aria-label={props.accessibility?.ariaLabel}
    >
      {/* {error && <div className="cam360-error">{error}</div>} */}
      <video
        ref={videoRef}
        className="cam360-video-hidden"
        playsInline
        muted
        controls={false}
      />

      {videoRef.current &&
        (!props.is_360_stream||videoFormat === "flat" ? (
          <FlatView video={videoRef.current} overlays={props.overlays} />
        ) : mode === "quad" ? (
          <QuadView
            video={videoRef.current}
            baseView={view}
            presets={presets}
            onPin={onPinFromQuad}
            perf={props.performance}
            quadZoom={quadZoom}
            onQuadZoomChange={setQuadZoom}
          />
        ) : props.patrol&&videoFormat!=='flat'&&videoFormat!=='quad'?<PatrolSingleView
        video={videoRef.current}
            view={view}
            overlays={props.overlays}
            bind={bind}
            perf={props.performance}
            autoRotate={true}
            startAngle={props.startAngle}
            endAngle={props.endAngle}
            rotationSpeed={props.rotationSpeed}
            loop={false}
            onRotationEnd={props.onRotationEnd}
            duration={props.duration}
            patrolPlaying={props.patrolPlaying}
        
        
        
        />:(
          <SingleView
            video={videoRef.current}
            view={view}
            overlays={props.overlays}
            bind={bind}
            perf={props.performance}
            autoRotate={true}
            startAngle={props.startAngle}
            endAngle={props.endAngle}
            rotationSpeed={props.rotationSpeed}
            loop={false}
            onRotationEnd={props.onRotationEnd}
            duration={props.duration}
           
          />
        ))}

      {pipPreset && videoRef.current && (
        <PiPOverlay
          video={videoRef.current}
          yaw={pipPreset.yaw}
          pitch={pipPreset.pitch}
          fov={pipPreset.fov ?? view.fov}
          onClose={() => setPipPreset(null)}
        />
      )}

      {/* {showMini && videoRef.current && (
        <MiniMap
          video={videoRef.current}
          yaw={view.yaw}
          pitch={view.pitch}
          fov={view.fov}
          position={props.ui?.miniMap?.position ?? "tr"}
          size={props.ui?.miniMap?.size ?? 180}
          onJump={(yaw, pitch) => setView((v) => ({ ...v, yaw, pitch }))}
        />
      )} */}

      {/* Sync Status Indicator */}
      {isSyncing && (
        <div
          style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#10b981',
            padding: '6px 12px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backdropFilter: 'blur(8px)',
            zIndex: 999,
            opacity: props.isHovered ? 1 : 0,
            transition: 'opacity 0.3s ease'
          }}
        >
          <div
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#10b981',
              animation: 'pulse 2s infinite'
            }}
          />
          Synced
        </div>
      )}

      <Controls
        playing={playing && !videoRef.current?.paused}
        onTogglePlay={() => {
          const v = videoRef.current;
          if (!v) return;
          v.paused ? v.play() : v.pause();
          setPlaying(!playing);
        }}
        onSnapshot={() => handleRef.current?.takeSnapshot()}
        onFullscreen={() => {
          const quad = document.querySelector(".cam360-quad");
          const single = document.querySelector(".cam360-stage");
          const el = mode === "quad" ? quad : single;
          if (!el) return;
          if (!document.fullscreenElement) el.requestFullscreen?.();
          else document.exitFullscreen?.();
        }}
        onTogglePip={showBrowserPipBtn ? toggleBrowserPiP : undefined}
        speed={speed}
        onSpeed={(s) => {
          setSpeed(s);
          const v = videoRef.current;
          if (v) v.playbackRate = s;
        }}
        presets={videoFormat === "360" ? presets : undefined}
        onPreset={(p) =>
          setView((v) => ({
            ...v,
            yaw: p.yaw,
            pitch: p.pitch,
            fov: p.fov ?? v.fov,
          }))
        }
        mode={mode}
        onModeChange={videoFormat === "360" ? setMode : undefined}
        videoFormat={videoFormat}
        onVideoFormatChange={setVideoFormat}
        isHovered={props.isHovered}
      />

      {mode === "quad" && videoFormat === "360" && (
        <div
          className={`cam360-quad-zoom-overlay ${
            props.isHovered ? "visible" : "hidden"
          }`}
          style={{
            opacity: props.isHovered ? 1 : 0,
            transform: props.isHovered ? "translateY(0)" : "translateY(-10px)",
            transition: "all 0.3s ease",
          }}
        >
          <div className="zoom-controls-compact">
            <div className="zoom-slider-container">
              <span className="zoom-label">Zoom</span>
              <input
                type="range"
                min="30"
                max="110"
                step="1"
                value={quadZoom}
                onChange={(e) => setQuadZoom(Number(e.target.value))}
                className="zoom-slider"
              />
              <span className="zoom-value">
                {Math.round(((110 - quadZoom) / (110 - 30)) * 100)}%
              </span>
            </div>
            <button
              className="reset-zoom-btn"
              onClick={() => setQuadZoom(90)}
              title="Reset Zoom"
            >
              🔄
            </button>
          </div>
        </div>
      )}

      {(props.ui?.controls?.timeline ?? true) && duration > 0 && (
        <Timeline
          current={current}
          duration={duration}
          onSeek={(t) => {
            const v = videoRef.current;
            if (!v) return;
            v.currentTime = t;
            props.onEvent?.({ type: "seek", to: t });
          }}
        />
      )}
      {/* 
      {showPTZ && (
        <PTZControls 
          onMove={handlePTZMove}
          onStop={handlePTZStop}
          onGotoPreset={handlePTZPreset}
          presets={presets}
        />
      )} */}

      {/* <div className="cam360-mode-toggle">
        <button
          onClick={() => setMode("bubble")}
          className={mode === "bubble" ? "active" : ""}
        >
          Single
        </button>
        <button
          onClick={() => setMode("quad")}
          className={mode === "quad" ? "active" : ""}
        >
          Quad
        </button>
      </div> */}
    </div>
  );
});
