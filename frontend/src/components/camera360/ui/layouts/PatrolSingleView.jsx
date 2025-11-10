import React, { useEffect, useRef, useState } from "react";
import { ThreeEquirectRenderer } from "../../renderers/gl/ThreeEquirectRenderer";

export function PatrolSingleView({
  video,
  view,
  overlays,
  bind,
  perf,
  autoRotate = false,
  startAngle,
  endAngle,
  rotationSpeed = 10,
  loop = true,
  duration,
  onRotationEnd,
  patrolPlaying
}) {
  const canvasRef = useRef(null);
  const yawRef = useRef(startAngle ?? 0);
  const directionRef = useRef(1);
  const finishedRef = useRef(false);
  const timerRef = useRef(null);
  console.log("yawRef==>",yawRef.current,);

  const [remaining, setRemaining] = useState(duration ?? 0);
  const [manualEnabled, setManualEnabled] = useState(false); // ✅ added

  // Attach mouse/touch bindings
  useEffect(() => bind(canvasRef.current?.parentElement || null), [bind]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !video) return;
  
    // 🩵 Reset rotation state when new video or angles come
    yawRef.current = startAngle ?? 0;
    directionRef.current = 1;
    finishedRef.current = false;
    setManualEnabled(false);
  
    let raf = 0;
    let stop = false;
    let lastTs = 0;
    let renderer = null;
    let rotationEndTriggered = false;
  
    try {
      renderer = new ThreeEquirectRenderer(canvas, video);
      if (perf) renderer.setPerf(perf);
  
      const maxStep = 1000 / (perf?.maxFps ?? 60);
  
      const isAngleRotateMode =
        autoRotate &&
        startAngle !== undefined &&
        endAngle !== undefined &&
        startAngle !== "" &&
        endAngle !== "" &&
        !manualEnabled;
  
      const isDurationMode =
        !isAngleRotateMode && autoRotate && duration !== undefined && duration !== null;
  
      // 🩵 Clear previous timer safely
      clearInterval(timerRef.current);
  
      if (isDurationMode && duration > 0) {
        setRemaining(duration);
        let dur = duration; // 🩵 local variable so we don’t mutate prop
  
        timerRef.current = setInterval(() => {
          dur -= 1;
          setRemaining((prev) => Math.max(prev - 1, 0));
          if (dur <= 0) {
            clearInterval(timerRef.current);
            setManualEnabled(true);
            if (typeof onRotationEnd === "function") onRotationEnd();
          }
        }, 1000);
      }
  
      const draw = (ts) => {
        if (stop) return;
        if (ts - lastTs < maxStep) {
          raf = requestAnimationFrame(draw);
          return;
        }
  
        const delta = (ts - lastTs) / 1000;
        lastTs = ts;
  
        // 🩵 Fresh rotation logic
        if (isAngleRotateMode && !finishedRef.current) {
          yawRef.current += directionRef.current * rotationSpeed * delta;
  
          if (directionRef.current === 1 && yawRef.current >= endAngle) {
            yawRef.current = endAngle;
            if (loop) {
              directionRef.current = -1;
            } else {
              finishedRef.current = true;
              setManualEnabled(true);
              if (!rotationEndTriggered && typeof onRotationEnd === "function") {
                rotationEndTriggered = true;
                onRotationEnd();
              }
            }
          } else if (directionRef.current === -1 && yawRef.current <= startAngle) {
            yawRef.current = startAngle;
            directionRef.current = 1;
          }
        }
  
        const currentYaw = isAngleRotateMode ? yawRef.current : view.yaw;
        const yawRad = (currentYaw * Math.PI) / 180;
        const pitchRad = (view.pitch * Math.PI) / 180;
        const fovRad = (view.fov * Math.PI) / 180;
        renderer.render(yawRad, pitchRad, fovRad);
  
        raf = requestAnimationFrame(draw);
      };
  
      raf = requestAnimationFrame(draw);
  
      return () => {
        stop = true;
        cancelAnimationFrame(raf);
        clearInterval(timerRef.current);
      };
    } catch (err) {
      console.error("Renderer init failed:", err);
    }
  }, [
    video,
    view.yaw,
    view.pitch,
    view.fov,
    perf,
    autoRotate,
    startAngle,
    endAngle,
    rotationSpeed,
    loop,
    duration,
    onRotationEnd,
    manualEnabled,
  ]);
  

  return (
    <div className="cam360-stage" style={{ position: "relative" }}>
      <canvas ref={canvasRef} className="cam360-canvas" />
      {duration && remaining > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: "10px",
            right: "10px",
            background: "rgba(0, 0, 0, 0.6)",
            color: "#fff",
            padding: "6px 10px",
            borderRadius: "8px",
            fontSize: "14px",
            fontFamily: "monospace",
          }}
        >
          ⏱ Remaining: {remaining}
        </div>
      )}
      {overlays}
    </div>
  );
}
