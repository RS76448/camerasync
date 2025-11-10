import * as THREE from "three";

export class ThreeEquirectRenderer {
  constructor(canvas, video) {
    this.canvas = canvas;
    this.video = video;
    this.perf = {
      maxFps: 60,
      useRVFC: true,
      qualityBias: 1,
      dprMin: 0.5,
      dprMax: 3.0,
      quality: "high",
    };
    this.lastResize = 0;
    this.lastFov = 80;
    this._isRendering = false;

    // Initialize Three.js scene
    this.initThreeJS();

    // Setup resize observer
    const ro = new ResizeObserver(() => this.resize(this.lastFov || 80));
    ro.observe(canvas);
  }

  initThreeJS() {
    // Create renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
    this.renderer.setClearColor(0x000000, 1.0);

    // Create scene
    this.scene = new THREE.Scene();

    // Create camera
    this.camera = new THREE.PerspectiveCamera(
      75, // fov
      this.canvas.clientWidth / this.canvas.clientHeight, // aspect
      0.1, // near
      1000 // far
    );

    // Create sphere geometry for 360° video
    const geometry = new THREE.SphereGeometry(500, 60, 40);

    // Create video texture
    this.videoTexture = new THREE.VideoTexture(this.video);
    this.videoTexture.minFilter = THREE.LinearFilter;
    this.videoTexture.magFilter = THREE.LinearFilter;
    this.videoTexture.wrapS = THREE.ClampToEdgeWrapping;
    this.videoTexture.wrapT = THREE.ClampToEdgeWrapping;
    this.videoTexture.flipY = true; // Important for 360° video

    // Create material
    const material = new THREE.MeshBasicMaterial({
      map: this.videoTexture,
      side: THREE.BackSide, // Render inside of sphere
    });

    // Create mesh
    this.sphere = new THREE.Mesh(geometry, material);
    this.scene.add(this.sphere);

    // Position camera at center
    this.camera.position.set(0, 0, 0);

    // Create controls for camera movement (optional)
    this.setupControls();
  }

  setupControls() {
    // Basic mouse controls for 360° navigation
    this.mouseX = 0;
    this.mouseY = 0;
    this.targetRotationX = 0;
    this.targetRotationY = 0;
    this.rotationSpeed = 0.002;

    // Mouse move handler
    const onMouseMove = (event) => {
      if (event.buttons === 1) {
        // Left mouse button pressed
        this.mouseX = event.clientX;
        this.mouseY = event.clientY;

        const rect = this.canvas.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        this.targetRotationY = (event.clientX - centerX) * this.rotationSpeed;
        this.targetRotationX = (event.clientY - centerY) * this.rotationSpeed;
      }
    };

    // Touch controls for mobile
    const onTouchMove = (event) => {
      if (event.touches.length === 1) {
        event.preventDefault();
        const touch = event.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        this.targetRotationY = (touch.clientX - centerX) * this.rotationSpeed;
        this.targetRotationX = (touch.clientY - centerY) * this.rotationSpeed;
      }
    };

    this.canvas.addEventListener("mousemove", onMouseMove);
    this.canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  }

  setPerf(opts) {
    this.perf = { ...this.perf, ...opts };

    // Apply quality presets
    if (opts.quality) {
      const presets = {
        low: {
          qualityBias: 0.7,
          dprMin: 0.3,
          dprMax: 1.5,
          maxFps: 30,
        },
        medium: {
          qualityBias: 1.0,
          dprMin: 0.5,
          dprMax: 2.0,
          maxFps: 45,
        },
        high: {
          qualityBias: 1.2,
          dprMin: 0.7,
          dprMax: 2.5,
          maxFps: 60,
        },
        ultra: {
          qualityBias: 1.5,
          dprMin: 1.0,
          dprMax: 3.0,
          maxFps: 60,
        },
      };
      const preset = presets[opts.quality];
      if (preset) {
        this.perf = { ...this.perf, ...preset };
      }
    }

    // Update renderer settings based on performance
    this.renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio * this.perf.qualityBias,
        this.perf.dprMax
      )
    );
  }

  resize(fovDeg) {
    const now = performance.now();
    if (now - this.lastResize < 200) return; // Debounce resize
    this.lastResize = now;

    // Prevent resize during render
    if (this._isRendering) return;

    // Get video dimensions for quality calculation
    const videoWidth = this.video.videoWidth || 1920;
    const videoHeight = this.video.videoHeight || 1080;

    // Calculate base DPR with quality bias
    const baseDpr = (window.devicePixelRatio || 1) * this.perf.qualityBias;

    // FOV scaling
    const fovScale = Math.pow(80 / Math.max(30, Math.min(120, fovDeg)), 0.3);

    // Consider video resolution for optimal scaling
    const resolutionScale = Math.min(
      2.0,
      Math.max(0.5, Math.sqrt((videoWidth * videoHeight) / (1920 * 1080)))
    );

    // Calculate target DPR
    const targetDpr = Math.max(
      this.perf.dprMin,
      Math.min(this.perf.dprMax, baseDpr * fovScale * resolutionScale)
    );

    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;

    // Update camera aspect ratio and FOV
    this.camera.aspect = width / height;
    this.camera.fov = fovDeg;
    this.camera.updateProjectionMatrix();

    // Update renderer size
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(targetDpr);
  }

  render(yawRad, pitchRad, fovRad) {
    this._isRendering = true;

    // Convert radians to degrees
    const fovDeg = (fovRad * 180) / Math.PI;
    this.lastFov = fovDeg;

    // Update camera rotation based on yaw and pitch
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = yawRad;
    this.camera.rotation.x = pitchRad;

    // Apply mouse/touch rotation
    this.camera.rotation.y += this.targetRotationY;
    this.camera.rotation.x += this.targetRotationX;

    // Clamp pitch to prevent over-rotation
    this.camera.rotation.x = Math.max(
      -Math.PI / 2,
      Math.min(Math.PI / 2, this.camera.rotation.x)
    );

    // Update video texture if video is ready
    if (
      this.video.readyState >= this.video.HAVE_CURRENT_DATA &&
      this.video.videoWidth > 0
    ) {
      this.videoTexture.needsUpdate = true;

      // Debug: Log video dimensions for 360 streams
    } else {
      // Debug: Log video state
    }

    // Resize if needed
    this.resize(fovDeg);

    // Render the scene
    this.renderer.render(this.scene, this.camera);

    this._isRendering = false;
  }

  // Method to update camera rotation programmatically
  setRotation(yawRad, pitchRad) {
    this.camera.rotation.y = yawRad;
    this.camera.rotation.x = pitchRad;
  }

  // Method to get current rotation
  getRotation() {
    return {
      yaw: this.camera.rotation.y,
      pitch: this.camera.rotation.x,
    };
  }

  // Method to reset rotation
  resetRotation() {
    this.camera.rotation.set(0, 0, 0);
    this.targetRotationX = 0;
    this.targetRotationY = 0;
  }

  // Method to set rotation speed
  setRotationSpeed(speed) {
    this.rotationSpeed = speed;
  }

  // Method to enable/disable controls
  setControlsEnabled(enabled) {
    if (enabled) {
      this.setupControls();
    } else {
      this.canvas.removeEventListener("mousemove", this.onMouseMove);
      this.canvas.removeEventListener("touchmove", this.onTouchMove);
    }
  }

  // Cleanup method
  dispose() {
    if (this.videoTexture) {
      this.videoTexture.dispose();
    }
    if (this.sphere && this.sphere.material) {
      this.sphere.material.dispose();
    }
    if (this.sphere && this.sphere.geometry) {
      this.sphere.geometry.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}
