import { spawn } from "child_process";

import net from "net";
import { URL } from "url";
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));
const activeStreams = new Map(); // shared across requests
class MediaMTXStreamer {
  constructor() {
    // this.MEDIA_SERVER_HOST = "localhost";
    this.MEDIA_SERVER_HOST = "kldemo.dyndns.org"
    this.MEDIA_SERVER_PORT = 8554;
    this.MEDIA_SERVER_WEBRTC_PORT = 8889;
    this.MEDIA_SERVER_API_PORT = 9997;
    this.MEDIA_SERVER_HLS_PORT = 8888;
    this.MEDIA_SERVER =
      "rtsp://" + this.MEDIA_SERVER_HOST + ":" + this.MEDIA_SERVER_PORT;
    this.MEDIA_SERVER_WEBRTC =
      "http://" + this.MEDIA_SERVER_HOST + ":" + this.MEDIA_SERVER_WEBRTC_PORT;
    this.MEDIA_SERVER_HLS =
      "http://" + this.MEDIA_SERVER_HOST + ":" + this.MEDIA_SERVER_HLS_PORT;
    this.MEDIA_API_SERVER =
      "http://" + this.MEDIA_SERVER_HOST + ":" + this.MEDIA_SERVER_API_PORT;
    this.STREAM_TIMEOUT = 10000; // 10 seconds timeout
    this.CONNECTION_TIMEOUT = 5000; // 5 seconds connection timeout
    this.activeStreams = activeStreams; //shared
  }

  /**
   * Comprehensive RTSP stream status checker
   * @param {string} rtspUrl - The RTSP URL to check
   * @returns {Promise<Object>} - Stream status object
   */
  async checkRtspUrl(rtspUrl) {
    try {
      // Validate RTSP URL format
      if (!this.isValidRtspUrl(rtspUrl)) {
        return {
          status: "invalid",
          error: "Invalid RTSP URL format",
          timestamp: new Date().toISOString(),
        };
      }

      // Parse URL components
      const urlParts = this.parseRtspUrl(rtspUrl);

      // Check network connectivity first
      const networkStatus = await this.checkNetworkConnectivity(
        urlParts.hostname,
        urlParts.port
      );
      if (!networkStatus.reachable) {
        return {
          status: "network_error",
          error: "Network unreachable",
          details: networkStatus,
          timestamp: new Date().toISOString(),
        };
      }

      // Check RTSP stream status
      const streamStatus = await this.checkStreamStatus(rtspUrl);

      // Check stream performance metrics
      const performanceMetrics = await this.checkStreamPerformance(rtspUrl);

      return {
        status: streamStatus.status,
        url: rtspUrl,
        network: networkStatus,
        stream: streamStatus,
        performance: performanceMetrics,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: "error",
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Validate RTSP URL format
   */
  isValidRtspUrl(rtspUrl) {
    try {
      const url = new URL(rtspUrl);
      return url.protocol === "rtsp:" && url.hostname && url.port;
    } catch {
      return false;
    }
  }

  /**
   * Parse RTSP URL into components
   */
  parseRtspUrl(rtspUrl) {
    try {
      const url = new URL(rtspUrl);
      return {
        protocol: url.protocol,
        hostname: url.hostname,
        port: parseInt(url.port) || 554,
        path: url.pathname,
        username: url.username,
        password: url.password,
      };
    } catch (error) {
      throw new Error(`Failed to parse RTSP URL: ${error.message}`);
    }
  }

  /**
   * Check network connectivity to RTSP server
   */
  async checkNetworkConnectivity(hostname, port) {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      const timeout = setTimeout(() => {
        socket.destroy();
        resolve({
          reachable: false,
          error: "Connection timeout",
          latency: null,
        });
      }, this.CONNECTION_TIMEOUT);

      const startTime = Date.now();

      socket.connect(port, hostname, () => {
        const latency = Date.now() - startTime;
        clearTimeout(timeout);
        socket.destroy();
        resolve({
          reachable: true,
          latency: latency,
          error: null,
        });
      });

      socket.on("error", (error) => {
        clearTimeout(timeout);
        socket.destroy();
        resolve({
          reachable: false,
          error: error.message,
          latency: null,
        });
      });
    });
  }

  /**
   * Check RTSP stream status using ffprobe
   */
  async checkStreamStatus(rtspUrl) {
    return new Promise((resolve) => {
      const ffprobe = spawn("ffprobe", [
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        "-rtsp_transport",
        "tcp",
        "-i",
        rtspUrl,
      ]);

      let output = "";
      let errorOutput = "";

      ffprobe.stdout.on("data", (data) => {
        output += data.toString();
      });

      ffprobe.stderr.on("data", (data) => {
        errorOutput += data.toString();
      });

      const timeout = setTimeout(() => {
        ffprobe.kill("SIGKILL");
        resolve({
          status: "timeout",
          error: "Stream check timeout",
          details: null,
        });
      }, this.STREAM_TIMEOUT);

      ffprobe.on("close", (code) => {
        clearTimeout(timeout);

        if (code === 0 && output) {
          try {
            const streamInfo = JSON.parse(output);
            resolve({
              status: "active",
              error: null,
              details: streamInfo,
            });
          } catch (parseError) {
            resolve({
              status: "parse_error",
              error: "Failed to parse stream info",
              details: null,
            });
          }
        } else {
          resolve({
            status: "dead",
            error: errorOutput || "Stream not responding",
            details: null,
          });
        }
      });

      ffprobe.on("error", (error) => {
        clearTimeout(timeout);
        resolve({
          status: "error",
          error: error.message,
          details: null,
        });
      });
    });
  }

  /**
   * Check stream performance metrics
   */
  async checkStreamPerformance(rtspUrl) {
    return new Promise((resolve) => {
      const ffprobe = spawn("ffprobe", [
        "-v",
        "quiet",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        "-rtsp_transport",
        "tcp",
        "-i",
        rtspUrl,
      ]);

      let output = "";
      const startTime = Date.now();

      ffprobe.stdout.on("data", (data) => {
        output += data.toString();
      });

      const timeout = setTimeout(() => {
        ffprobe.kill("SIGKILL");
        resolve({
          responseTime: Date.now() - startTime,
          status: "timeout",
          bitrate: null,
          frameRate: null,
          resolution: null,
        });
      }, this.STREAM_TIMEOUT);

      ffprobe.on("close", (code) => {
        clearTimeout(timeout);
        const responseTime = Date.now() - startTime;

        if (code === 0 && output) {
          try {
            const streamInfo = JSON.parse(output);
            const videoStream = streamInfo.streams?.find(
              (s) => s.codec_type === "video"
            );

            resolve({
              responseTime: responseTime,
              status: "success",
              bitrate: this.extractBitrate(streamInfo.format),
              frameRate: this.extractFrameRate(videoStream),
              resolution: this.extractResolution(videoStream),
              isSlow: responseTime > 3000, // Consider slow if > 3 seconds
            });
          } catch (parseError) {
            resolve({
              responseTime: responseTime,
              status: "parse_error",
              bitrate: null,
              frameRate: null,
              resolution: null,
              isSlow: responseTime > 3000,
            });
          }
        } else {
          resolve({
            responseTime: responseTime,
            status: "failed",
            bitrate: null,
            frameRate: null,
            resolution: null,
            isSlow: false,
          });
        }
      });

      ffprobe.on("error", (error) => {
        clearTimeout(timeout);
        resolve({
          responseTime: Date.now() - startTime,
          status: "error",
          error: error.message,
          bitrate: null,
          frameRate: null,
          resolution: null,
          isSlow: false,
        });
      });
    });
  }

  /**
   * Extract bitrate from format info
   */
  extractBitrate(format) {
    if (format && format.bit_rate) {
      const bitrate = parseInt(format.bit_rate);
      return {
        value: bitrate,
        kbps: Math.round(bitrate / 1000),
        mbps: Math.round((bitrate / 1000000) * 100) / 100,
      };
    }
    return null;
  }

  /**
   * Extract frame rate from video stream
   */
  extractFrameRate(videoStream) {
    if (videoStream && videoStream.r_frame_rate) {
      const [num, den] = videoStream.r_frame_rate.split("/");
      if (num && den) {
        return Math.round((parseInt(num) / parseInt(den)) * 100) / 100;
      }
    }
    return null;
  }

  /**
   * Extract resolution from video stream
   */
  extractResolution(videoStream) {
    if (videoStream && videoStream.width && videoStream.height) {
      return {
        width: videoStream.width,
        height: videoStream.height,
        aspectRatio:
          Math.round((videoStream.width / videoStream.height) * 100) / 100,
      };
    }
    return null;
  }

  /**
   * Start streaming with enhanced error handling
   */

  static async startStream(req, res) {
    try {
      const { rtspUrl, streamName } = req.body;

      if (!rtspUrl || !streamName) {
        return res.status(400).json({
          status: false,
          error: "Missing rtspUrl or streamName",
          timestamp: new Date().toISOString(),
        });
      }

      // Call MediaMTX API to create a new path
      const mediaServer = new MediaMTXStreamer();
      console.log("mediaServer", mediaServer);
      const apiUrl = `${mediaServer.MEDIA_API_SERVER}/v3/config/paths/add/${streamName}`;
      console.log("apiUrl", apiUrl);
      const data = {
        source: rtspUrl,
        sourceProtocol: "tcp",
      };
      console.log("data", data);
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return res.json({
        message: "Stream registered successfully with MediaMTX",
        status: true,
        streamName,
        details: response,
        playback: {
          hls: `${mediaServer.MEDIA_SERVER_HLS}/${streamName}/index.m3u8`,
          webrtc: `${mediaServer.MEDIA_SERVER_WEBRTC}/${streamName}/whep`,
        },
        timestamp: new Date().toISOString(),
      });
      if (!response.ok) {
        const err = await response.text();
        return res.status(500).json({
          status: false,
          error: "MediaMTX rejected stream",
          details: err,
          timestamp: new Date().toISOString(),
        });
      }
      const text = await response.text(); // first check raw response
      console.log("Raw response:", text);
      let json;
      try {
        json = JSON.parse(text);
      } catch (e) {
        console.error("Response was not valid JSON");
        return;
      }
      console.log("Parsed JSON:", json);

      const result = await response.json();
    } catch (error) {
      console.error("Error starting stream:", error);
      res.status(500).json({
        status: false,
        error: "Failed to register stream with MediaMTX",
        details: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Get status of all active streams
   */
  getActiveStreamsStatus() {
    const streams = [];
    for (const [streamName, streamInfo] of this.activeStreams) {
      streams.push({
        streamName,
        startTime: streamInfo.startTime,
        rtspUrl: streamInfo.rtspUrl,
        uptime: Date.now() - streamInfo.startTime.getTime(),
        isActive: !streamInfo.process.killed,
        playback: {
          hls: `http://localhost:8888/${streamName}/index.m3u8`,
          webrtc: `http://localhost:8889/${streamName}/whep`,
        },
      });
    }
    return streams;
  }

  /**
   * Stop a specific stream
   */
  stopStream(streamName) {
    const stream = this.activeStreams.get(streamName);
    if (!stream)
      return { success: false, message: `Stream ${streamName} not found` };

    const proc = stream.process;
    let killed = false;

    try {
      // gentle
      proc.kill(); // default 'SIGTERM' equivalent
      killed = true;
    } catch {}

    // force after 2s if still alive
    const forceKill = () => {
      if (!proc.killed) {
        if (process.platform === "win32") {
          spawn("taskkill", ["/PID", String(proc.pid), "/T", "/F"]);
        } else {
          try {
            proc.kill("SIGKILL");
          } catch {}
        }
      }
      this.activeStreams.delete(streamName);
    };

    setTimeout(forceKill, 2000);

    return {
      success: true,
      message: `Stopped stream ${streamName}`,
      streamList: this.activeStreams,
    };
  }

  /**
   * Stream video from HTTP/HTTPS URL (AWS S3, CloudFront, etc.) to MediaMTX
   * This creates a progressive stream without downloading the entire file
   */
  static async streamVideoFromUrlPrev(req, res) {
    try {
      const { videoUrl, streamName, options = {} } = req.body;

      if (!videoUrl || !streamName) {
        return res.status(400).json({
          error: "Missing videoUrl or streamName",
          timestamp: new Date().toISOString(),
        });
      }

      // Validate video URL
      if (!videoUrl.startsWith("http://") && !videoUrl.startsWith("https://")) {
        return res.status(400).json({
          error: "Invalid video URL. Must be HTTP or HTTPS",
          timestamp: new Date().toISOString(),
        });
      }

      // Check if stream name is already in use
      const streamer = new MediaMTXStreamer();
      if (streamer.activeStreams.has(streamName)) {
        return res.status(409).json({
          error: "Stream name already in use",
          timestamp: new Date().toISOString(),
        });
      }

      // Build ffmpeg command for HTTP streaming
      const ffmpegArgs = [
        "-i",
        "rolling-marbles-360-tb.mp4",

        // Force AV1 decoding to allow transcoding
        "-strict",
        "experimental",

        // Video transcoding (always)
        "-c:v",
        "libx264", // Transcode AV1 → H.264
        "-preset",
        "fast",
        "-crf",
        "23",
        "-maxrate",
        "2M",
        "-bufsize",
        "4M",
        "-vf",
        "scale=3840:1920", // Optional downscale
        "-pix_fmt",
        "yuv420p",

        // Audio transcoding
        "-c:a",
        "aac",
        "-b:a",
        "128k",

        // Network options
        "-reconnect",
        "1",
        "-reconnect_at_eof",
        "1",
        "-reconnect_streamed",
        "1",
        "-reconnect_delay_max",
        "5",

        // Output format
        "-f",
        "rtsp",
        "-rtsp_transport",
        "tcp",

        // Output URL
        `${streamer.MEDIA_SERVER}/${streamName}`,
      ];

      // Add custom options if provided
      if (options.segmentDuration) {
        ffmpegArgs.splice(
          -2,
          0,
          "-segment_time",
          options.segmentDuration.toString()
        );
      }

      if (options.startTime) {
        ffmpegArgs.splice(2, 0, "-ss", options.startTime.toString());
      }

      if (options.duration) {
        ffmpegArgs.splice(2, 0, "-t", options.duration.toString());
      }

      // Spawn ffmpeg process
      const ffmpeg = spawn("ffmpeg", ffmpegArgs);

      // Track stream progress
      let streamStats = {
        startTime: new Date(),
        bytesProcessed: 0,
        framesProcessed: 0,
        errors: [],
        warnings: [],
      };

      // Store stream reference
      streamer.activeStreams.set(streamName, {
        process: ffmpeg,
        startTime: streamStats.startTime,
        videoUrl: videoUrl,
        type: "http_stream",
        stats: streamStats,
        lastHeartbeat: Date.now(), // 👈 important
      });

      // Monitor ffmpeg output
      ffmpeg.stderr.on("data", (data) => {
        const output = data.toString();
        console.log(`[ffmpeg ${streamName}] ${output}`);

        // Parse progress information
        MediaMTXStreamer.parseFfmpegProgress(output, streamStats);
      });

      ffmpeg.stdout.on("data", (data) => {
        streamStats.bytesProcessed += data.length;
      });

      // Handle process events
      ffmpeg.on("exit", (code) => {
        console.log(`Video stream ${streamName} ended with code ${code}`);

        streamer.activeStreams.delete(streamName);
        return res.json({
          message: "Video stream ended with code " + code,
          streamName: streamName,
          timestamp: new Date().toISOString(),
        });
      });

      ffmpeg.on("error", (error) => {
        console.error(`Video stream ${streamName} error:`, error);
        streamStats.errors.push(error.message);
        streamer.activeStreams.delete(streamName);
        return res.json({
          message: "Video stream error: " + error.message,
          streamName: streamName,
          timestamp: new Date().toISOString(),
        });
      });

      // Wait a moment to ensure stream starts successfully
      setTimeout(() => {
        if (ffmpeg.killed) {
          return res.status(500).json({
            error: "Failed to start video stream",
            timestamp: new Date().toISOString(),
          });
        }
      }, 2000);

      res.json({
        message: "Video stream started successfully",
        streamName: streamName,
        videoUrl: videoUrl,
        playback: {
          hls: `http://localhost:8888/${streamName}/index.m3u8`,
          webrtc: `http://localhost:8889/${streamName}/whep`,
          dash: `http://localhost:8888/${streamName}/manifest.mpd`,
        },
        options: options,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error starting video stream:", error);
      res.status(500).json({
        error: "Failed to start video stream",
        details: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  static async streamVideoFromUrl(req, res) {
    try {
      const { videoUrl, streamName, options = {} } = req.body;

      if (!videoUrl || !streamName) {
        return res
          .status(400)
          .json({ error: "Missing videoUrl or streamName" });
      }

      if (!videoUrl.startsWith("http://") && !videoUrl.startsWith("https://")) {
        return res
          .status(400)
          .json({ error: "Invalid video URL. Must be HTTP or HTTPS" });
      }

      const streamer = new MediaMTXStreamer();
      if (streamer.activeStreams.has(streamName)) {
        return res.status(409).json({ error: "Stream name already in use" });
      }

      const ffmpegArgs = [
        "-re",
        "-i",
        videoUrl,
        "-reconnect",
        "1",
        "-reconnect_at_eof",
        "1",
        "-reconnect_streamed",
        "1",
        "-reconnect_delay_max",
        "5",
        ...(options.transcode
          ? [
              "-c:v",
              "libx264",
              "-preset",
              "fast",
              "-crf",
              "23",
              "-maxrate",
              "2M",
              "-bufsize",
              "4M",
              "-c:a",
              "aac",
              "-b:a",
              "128k",
            ]
          : ["-c:v", "copy", "-c:a", "copy"]),
        "-f",
        "rtsp",
        `${streamer.MEDIA_SERVER}/${streamName}`,
      ];

      const ffmpeg = spawn("ffmpeg", ffmpegArgs);

      let responded = false; // 🚀 prevent duplicate res.json
      let started = false;

      streamer.activeStreams.set(streamName, {
        process: ffmpeg,
        videoUrl,
        startTime: new Date(),
        lastHeartbeat: Date.now(),
      });

      ffmpeg.stderr.on("data", (data) => {
        const output = data.toString();
        console.log(`[ffmpeg ${streamName}] ${output}`);

        if (!started && /frame=\s*\d+/i.test(output)) {
          started = true;
          if (!responded) {
            responded = true;
            return res.json({
              message: "Video stream started successfully",
              status: true,
              streamName,
              playback: {
                hls: `http://localhost:8888/${streamName}/index.m3u8`,
                webrtc: `http://localhost:8889/${streamName}/whep`,
                dash: `http://localhost:8888/${streamName}/manifest.mpd`,
              },
            });
          }
        }
      });

      ffmpeg.on("exit", (code) => {
        console.log(`Stream ${streamName} exited with code ${code}`);
        streamer.activeStreams.delete(streamName);

        if (!responded) {
          responded = true;
          return res
            .status(500)
            .json({ status: false, error: "Stream failed to start", code });
        }
      });

      ffmpeg.on("error", (err) => {
        console.error(`Stream ${streamName} error:`, err);
        streamer.activeStreams.delete(streamName);

        if (!responded) {
          responded = true;
          return res.status(500).json({ status: false, error: err.message });
        }
      });

      // Safety timeout
      setTimeout(() => {
        if (!started && !responded) {
          responded = true;
          ffmpeg.kill("SIGTERM");
          streamer.activeStreams.delete(streamName);
          return res
            .status(504)
            .json({ status: false, error: "Stream did not start in time" });
        }
      }, 10000);
    } catch (err) {
      console.error("Unexpected error:", err);
      if (!res.headersSent) {
        return res.status(500).json({ status: false, error: err.message });
      }
    }
  }

  /**
   * Parse ffmpeg progress output to track streaming statistics
   */
  static parseFfmpegProgress(output, stats) {
    // Parse frame information
    const frameMatch = output.match(/frame=\s*(\d+)/);
    if (frameMatch) {
      stats.framesProcessed = parseInt(frameMatch[1]);
    }

    // Parse time information
    const timeMatch = output.match(/time=\s*(\d{2}):(\d{2}):(\d{2})/);
    if (timeMatch) {
      const hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      const seconds = parseInt(timeMatch[3]);
      stats.currentTime = hours * 3600 + minutes * 60 + seconds;
    }

    // Parse bitrate information
    const bitrateMatch = output.match(/bitrate=\s*([\d.]+)\s*kbits\/s/);
    if (bitrateMatch) {
      stats.currentBitrate = parseFloat(bitrateMatch[1]);
    }

    // Parse speed information
    const speedMatch = output.match(/speed=\s*([\d.]+)x/);
    if (speedMatch) {
      stats.currentSpeed = parseFloat(speedMatch[1]);
    }

    // Detect warnings and errors
    if (output.includes("Warning:")) {
      stats.warnings.push(output.trim());
    }
    if (output.includes("Error:")) {
      stats.errors.push(output.trim());
    }
  }

  /**
   * Get detailed status of a specific stream
   */
  static async getStreamStatus(req, res) {
    try {
      const { streamName } = req.body;

      if (!streamName) {
        return res.status(400).json({
          error: "Missing streamName",
          timestamp: new Date().toISOString(),
        });
      }

      const streamer = new MediaMTXStreamer();
      const stream = streamer.activeStreams.get(streamName);

      if (!stream) {
        return res.status(404).json({
          error: "Stream not found",
          timestamp: new Date().toISOString(),
        });
      }

      // Calculate uptime and performance metrics
      const uptime = Date.now() - stream.startTime.getTime();
      const isActive = !stream.process.killed;

      // Get process memory usage if available
      let memoryUsage = null;
      try {
        if (stream.process.pid) {
          // This is a simplified approach - in production you might want to use psutil or similar
          memoryUsage = {
            pid: stream.process.pid,
            active: isActive,
          };
        }
      } catch (error) {
        console.warn("Could not get process info:", error.message);
      }

      res.json({
        streamName: streamName,
        status: {
          isActive: isActive,
          uptime: uptime,
          startTime: stream.startTime,
          type: stream.type || "unknown",
        },
        source: stream.videoUrl || stream.rtspUrl,
        performance: stream.stats || {},
        memory: memoryUsage,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error getting stream status:", error);
      res.status(500).json({
        error: "Failed to get stream status",
        details: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Get list of all active streams
   */
  static async getStreamList(req, res) {
    try {
      const streamer = new MediaMTXStreamer();
      const streams = streamer.getActiveStreamsStatus();

      res.json({
        totalStreams: streams.length,
        streams: streams,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error getting stream list:", error);
      res.status(500).json({
        error: "Failed to get stream list",
        details: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Stop a specific stream
   */
  static async stopStream(req, res) {
    try {
      const { streamName } = req.body;
      if (!streamName)
        return res.status(400).json({ error: "Missing streamName" });

      // Use the same shared registry
      const streamer = new MediaMTXStreamer();
      const result = streamer.stopStream(streamName);

      if (result.success) return res.json({ message: result.message });
      return res.status(404).json({ error: result.message });
    } catch (e) {
      return res
        .status(500)
        .json({ error: "Failed to stop stream", details: e.message });
    }
  }

  /**
   * Restart a stream with the same parameters
   */
  static async restartStream(req, res) {
    try {
      const { streamName } = req.body;

      if (!streamName) {
        return res.status(400).json({
          error: "Missing streamName",
          timestamp: new Date().toISOString(),
        });
      }

      const streamer = new MediaMTXStreamer();
      const stream = streamer.activeStreams.get(streamName);

      if (!stream) {
        return res.status(404).json({
          error: "Stream not found",
          timestamp: new Date().toISOString(),
        });
      }

      // Stop the current stream
      streamer.stopStream(streamName);

      // Wait a moment for cleanup
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Restart based on stream type
      if (stream.type === "http_stream") {
        // Restart HTTP stream
        const restartReq = {
          body: {
            videoUrl: stream.videoUrl,
            streamName: streamName,
          },
        };
        const restartRes = {
          status: (code) => ({ json: (data) => data }),
          json: (data) => data,
        };

        await this.streamVideoFromUrl(restartReq, restartRes);

        res.json({
          message: `Stream ${streamName} restarted successfully`,
          timestamp: new Date().toISOString(),
        });
      } else {
        // Restart RTSP stream
        const restartReq = {
          body: {
            rtspUrl: stream.rtspUrl,
            streamName: streamName,
          },
        };
        const restartRes = {
          status: (code) => ({ json: (data) => data }),
          json: (data) => data,
        };

        await this.startStream(restartReq, restartRes);

        res.json({
          message: `Stream ${streamName} restarted successfully`,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error("Error restarting stream:", error);
      res.status(500).json({
        error: "Failed to restart stream",
        details: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
  static async heartbeat(req, res) {
    const { streamName } = req.body;

    if (!activeStreams.has(streamName)) {
      return res.status(404).json({ error: "Stream not found" });
    }

    // Update last seen
    const streamData = activeStreams.get(streamName);
    streamData.lastHeartbeat = Date.now();
    activeStreams.set(streamName, streamData);
    //    this.stopStream(streamName);
    res.json({ ok: true, streamData: streamData });
  }

  static async cleanupStreams() {
    const now = Date.now();
    const clearedStreams = [];
    for (const [streamName, streamData] of activeStreams.entries()) {
      if (now - streamData.lastHeartbeat > 90000) {
        // 30s timeout
        console.log(`⚠️ No heartbeat for ${streamName}, stopping FFmpeg...`);

        try {
          streamData.process.kill("SIGKILL");
        } catch (err) {
          console.error("Failed to kill FFmpeg:", err);
        }

        activeStreams.delete(streamName);
        clearedStreams.push(streamName);
      }
    }
    return clearedStreams;
  }
}

export default MediaMTXStreamer;
