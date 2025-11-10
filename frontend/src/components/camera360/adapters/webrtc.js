function waitForIceGatheringComplete(pc) {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const onChange = () => {
      // if (pc.iceGatheringState === "complete") {
      pc.removeEventListener("icegatheringstatechange", onChange);
      resolve();
      // }
    };
    pc.addEventListener("icegatheringstatechange", onChange);
  });
}

export function createWebrtcAdapter(src) {
  console.log("src==>in webrtc adapter", src);
  let pc = null;
  let videoEl = null;
  let statsTimeout = null;
  return {
    name: "webrtc",
    async attach(video) {
      try {
        videoEl = video;
        pc = new RTCPeerConnection({
          sdpSemantics: "unified-plan",
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });
        pc.addTransceiver("video", { direction: "recvonly" });
        pc.ontrack = (e) => {
          const stream = e.streams[0] ?? new MediaStream([e.track]);
          videoEl.srcObject = stream;
          videoEl.muted = true;
          videoEl.setAttribute("playsinline", "");
          videoEl.autoplay = true;
          videoEl.addEventListener(
            "loadedmetadata",
            () => {
              // console.log('dims', videoEl.videoWidth, videoEl.videoHeight);
              videoEl?.play().catch(() => {});
            },
            { once: true }
          );
        };
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await waitForIceGatheringComplete(pc);
        const res = await fetch(src.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/sdp",
            ...(src.token ? { Authorization: `Bearer ${src.token}` } : {}),
          },
          body: offer.sdp || "",
        });
        console.log("res==>in webrtc adapter", res);
        const answerSdp = await res.text();
        await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
        pc.addEventListener("icegatheringstatechange", () =>
          console.log("iceGathering=", pc.iceGatheringState)
        );
        pc.addEventListener("iceconnectionstatechange", () =>
          console.log("iceConnection=", pc.iceConnectionState)
        );
        pc.addEventListener("connectionstatechange", () =>
          console.log("connection=", pc.connectionState)
        );
        pc.onicecandidate = (e) => console.log("iceCandidate:", !!e.candidate);

        videoEl.onloadedmetadata = () => console.log("loadedmetadata");
        videoEl.onplaying = () => console.log("playing");

        statsTimeout = setTimeout(async () => {
          // Check if pc is still valid before calling getStats
          if (pc && pc.connectionState !== "closed") {
            try {
              const stats = await pc.getStats();
              stats.forEach((r) => {
                if (r.type === "inbound-rtp" && r.kind === "video") {
                  console.log(
                    "bytesReceived",
                    r.bytesReceived,
                    "framesDecoded",
                    r.framesDecoded
                  );
                }
              });
            } catch (error) {
              console.warn("Failed to get WebRTC stats:", error);
            }
          }
          statsTimeout = null;
        }, 5000);
      } catch (error) {
        console.error("Failed to attach WebRTC stream:", error);
        // Clean up on error
        if (pc) {
          pc.close();
          pc = null;
        }
        const newerror = new Error("Camera stream is not working");
        // throw newerror;
      }
    },

    async detach() {
      // Clear any pending stats timeout
      if (statsTimeout) {
        clearTimeout(statsTimeout);
        statsTimeout = null;
      }

      if (pc) {
        pc.getSenders().forEach((s) => s.track && s.track.stop());
        pc.close();
        pc = null;
      }
      if (videoEl) {
        videoEl.srcObject = null;
        videoEl = null;
      }
    },
    async play() {
      try {
        await videoEl?.play();
      } catch (error) {
        console.warn("Failed to play WebRTC video:", error);
      }
    },
    async pause() {
      try {
        videoEl?.pause();
      } catch (error) {
        console.warn("Failed to pause WebRTC video:", error);
      }
    },
  };
}
