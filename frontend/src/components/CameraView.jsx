import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance, { hostname } from "../services/axiosConfig"; // Use configured axios
import { FiCopy, FiEye, FiEyeOff } from "react-icons/fi";
import PlayerModal from "./PlayerModal";

function CameraView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patrol, setPatrol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [camerasLoading, setCamerasLoading] = useState(false);
  const [draggedCamera, setDraggedCamera] = useState(null);
  const [cameraPositions, setCameraPositions] = useState({});
  const [cameraForm, setCameraForm] = useState({
    deviceType: "camera",
    name: "",
    ip: "",
    port: "80",
    externalLink: "",
    account: "",
    password: "",
    cameraType: "360",
    liveStream: false,
    is_360_stream: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [camera, setCamera] = useState({});
  // hostname and axios are now imported from axiosConfig with proper headers
  
  const fetchCameras = useCallback(async () => {
    try {
      setCamerasLoading(true);
      const response = await axiosInstance.get(`/api/cameras/patrol/${id}`);
      const camerasData = response.data.data;
      setCameras(camerasData);

      // Load existing positions
      const positions = {};
      camerasData.forEach((camera) => {
        if (camera.position_x !== null && camera.position_y !== null) {
          positions[camera.id] = {
            x: camera.position_x,
            y: camera.position_y,
          };
        }
      });
      setCameraPositions(positions);
    } catch (err) {
      console.error("Error fetching cameras:", err);
      setCameras([]);
    } finally {
      setCamerasLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const fetchPatrol = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get(`/api/patrols/${id}`);
        setPatrol(response.data.data);
      } catch (err) {
        setError(err.response?.data?.error || "Patrol not found");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchPatrol();
      fetchCameras();
    }
  }, [id, fetchCameras]);

  const handleBack = () => {
    navigate(-1);
  };

  const handleCameraFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCameraForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(cameraForm.externalLink);
  };

  const handleDragStart = (e, camera) => {
    if (!editMode) {
      e.preventDefault();
      return;
    }
    setDraggedCamera(camera);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", e.target.outerHTML);
  };

  const handleDragOver = (e) => {
    if (!editMode) {
      e.preventDefault();
      return;
    }
    e.preventDefault();

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if drop position is within image boundaries
    const xPercent = (x / rect.width) * 100;
    const yPercent = (y / rect.height) * 100;

    const isWithinBounds =
      xPercent >= 0 && xPercent <= 100 && yPercent >= 0 && yPercent <= 100;

    // Set appropriate cursor based on position
    e.dataTransfer.dropEffect = isWithinBounds ? "move" : "none";

    // Add visual feedback to the drop zone
    if (isWithinBounds) {
      e.currentTarget.style.border = "2px dashed #3b82f6";
    } else {
      e.currentTarget.style.border = "2px dashed #ef4444";
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();

    if (!draggedCamera || !editMode) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Calculate percentage position relative to image
    let xPercent = (x / rect.width) * 100;
    let yPercent = (y / rect.height) * 100;

    // Constrain position to image boundaries (0% to 100%)
    xPercent = Math.max(0, Math.min(100, xPercent));
    yPercent = Math.max(0, Math.min(100, yPercent));

    // Update camera position
    const newPositions = {
      ...cameraPositions,
      [draggedCamera.id]: { x: xPercent, y: yPercent },
    };
    setCameraPositions(newPositions);

    // Save position to database
    try {
      await axiosInstance.put(`/api/cameras/${draggedCamera.id}`, {
        position_x: xPercent,
        position_y: yPercent,
      });
      console.log(
        `Camera ${draggedCamera.name} moved to position (${xPercent.toFixed(
          1
        )}%, ${yPercent.toFixed(1)}%)`
      );
    } catch (error) {
      console.error("Error saving camera position:", error);
      alert(
        "Error updating camera position: " +
          (error.response?.data?.error || error.message)
      );
    }

    setDraggedCamera(null);

    // Remove border after drop
    e.currentTarget.style.border = "none";
  };

  const handleDragEnd = () => {
    setDraggedCamera(null);
  };

  const handleRemoveCamera = async (cameraId) => {
    if (
      window.confirm(
        "Are you sure you want to remove this camera from the image?"
      )
    ) {
      try {
        // Remove position from database
        await axiosInstance.put(`/api/cameras/${cameraId}`, {
          position_x: null,
          position_y: null,
        });

        // Update local state
        const newPositions = { ...cameraPositions };
        delete newPositions[cameraId];
        setCameraPositions(newPositions);

        // Refresh cameras list
        fetchCameras();
      } catch (error) {
        console.error("Error removing camera:", error);
        alert(
          "Error removing camera: " +
            (error.response?.data?.error || error.message)
        );
      }
    }
  };

  const handleContextMenu = (e, cameraId) => {
    e.preventDefault();
    if (window.confirm("Remove this camera from the image?")) {
      handleRemoveCamera(cameraId);
    }
  };

  const handleDeleteCamera = async (cameraId) => {
    if (
      window.confirm("Are you sure you want to delete this camera permanently?")
    ) {
      try {
        await axiosInstance.delete(`/api/cameras/${cameraId}`);

        // Refresh cameras list
        fetchCameras();
      } catch (error) {
        console.error("Error deleting camera:", error);
        alert(
          "Error deleting camera: " +
            (error.response?.data?.error || error.message)
        );
      }
    }
  };

  const handleCameraDragStart = (e, camera) => {
    if (!editMode) {
      e.preventDefault();
      return;
    }
    setDraggedCamera(camera);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/html", e.target.outerHTML);
  };

  const handleCameraDragEnd = () => {
    setDraggedCamera(null);
  };

  const handleDragLeave = (e) => {
    // Remove border when leaving drop zone
    e.currentTarget.style.border = "none";
  };

  const handleApplyCamera = async () => {
    try {
      // Prepare camera data for API
      const cameraData = {
        patrol_id: parseInt(id), // Convert patrol ID to integer
        name: cameraForm.name,
        ip: cameraForm.ip,
        port: parseInt(cameraForm.port) || 80,
        external_link: cameraForm.externalLink,
        account: cameraForm.account,
        password: cameraForm.password,
        camera_type: cameraForm.cameraType,
        live_stream: cameraForm.liveStream,
        is_360_stream: cameraForm.cameraType === "360" ? true : false,
      };

      // Call the API to create camera
      const createResponse = await axiosInstance.post(`/api/cameras`, cameraData);

      if (createResponse.data.success) {
        console.log("Camera created successfully:", createResponse.data);
        setShowCameraModal(false);

        // Reset form
        setCameraForm({
          deviceType: "camera",
          name: "",
          ip: "",
          port: "80",
          externalLink: "",
          account: "",
          password: "",
          cameraType: "360",
          liveStream: false,
          is_360_stream: false,
        });

        // You could add a success notification here
        alert("Camera created successfully!");

        // Refresh cameras list
        const camerasResponse = await axiosInstance.get(`/api/cameras/patrol/${id}`);
        setCameras(camerasResponse.data.data);
      }
    } catch (error) {
      console.error("Error creating camera:", error);
      alert(
        "Error creating camera: " +
          (error.response?.data?.error || error.message)
      );
    }
  };

  const handleApplyVideo = async () => {
    try {
      // Get the video file from the form
      const videoFile = document.getElementById("video-file")?.files[0];

      if (!videoFile) {
        alert("Please select a video file");
        return;
      }

      // Create FormData for file upload
      const formData = new FormData();
      formData.append("video", videoFile);
      formData.append("patrol_id", id);
      formData.append("name", cameraForm.name || "Video Camera");
      formData.append("ip", "");
      formData.append("port", "");
      formData.append("account", "");
      formData.append("password", "");
      formData.append("camera_type", "video");
      formData.append("live_stream", false);
      formData.append("is_360_stream", cameraForm.is_360_stream ? true : false);

      console.log("formData==>in handleApplyVideo", formData);
      // Upload video and create camera
        const response = await axiosInstance.post(`/api/videos/upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.data.success) {
        // console.log("Video uploaded successfully:", response.data);
        alert("Video uploaded and camera created successfully!");

        // Close modal and refresh cameras list
        setShowCameraModal(false);

        // Reset form
        setCameraForm({
          deviceType: "video",
          name: "",
          ip: "",
          port: "80",
          externalLink: "",
          account: "",
          password: "",
          cameraType: "360",
          liveStream: false,
          is_360_stream: false,
        });

        // Refresh cameras list
        const camerasResponse = await axiosInstance.get(`/api/cameras/patrol/${id}`);
        setCameras(camerasResponse.data.data);
      } else {
        throw new Error(response.data.error || "Failed to upload video");
      }
    } catch (error) {
      console.error("Error uploading video:", error);
      alert(
        "Error uploading video: " +
          (error.response?.data?.error || error.message)
      );
    }
  };

  if (loading) {
    return (
      <div className="w-full h-screen bg-[#2a2a2a] flex items-center justify-center">
        <div className="text-white text-xl">Loading patrol image...</div>
      </div>
    );
  }

  if (error || !patrol) {
    return (
      <div className="w-full h-screen bg-[#2a2a2a] flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">
            {error || "Patrol not found"}
          </div>
          <button
            onClick={handleBack}
            className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-[#2a2a2a] flex flex-col">
      {/* Full Screen Header */}
      <div className="w-full bg-[#3a3a3a] px-6 py-4 border-b border-gray-600 flex items-center justify-between">
        <h2 className="text-white text-lg font-semibold">{patrol.name}</h2>
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              setEditMode(!editMode);
              if (editMode) {
                fetchCameras();
              }
              console.log("editMode", editMode);
            }}
            className={`px-4 py-2 rounded text-sm transition-colors font-semibold ${
              editMode
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-gray-600 text-white hover:bg-gray-700"
            }`}
          >
            {editMode ? "Exit Edit" : "Edit"}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <div className="w-80 bg-[#3a3a3a] border-r border-gray-600 flex flex-col">
          {/* New Camera Section */}
          <div className="p-6">
            {editMode && (
              <div className="mb-4 p-3 bg-blue-600 bg-opacity-20 border border-blue-500 rounded-lg">
                <div className="text-blue-400 text-sm font-medium">
                  Edit Mode Active
                </div>
              </div>
            )}
            <div className="bg-[#4a4a4a] rounded-lg overflow-hidden">
              {/* Header */}
              <div
                onClick={() => setShowCameraModal(true)}
                className="bg-[#5a5a5a] px-4 py-3 flex items-center gap-3 cursor-pointer "
              >
                <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center">
                  <span className="text-white text-lg font-light">+</span>
                </div>
                <h3 className="text-white text-lg font-medium">New Camera</h3>
              </div>

              {/* Content Area */}
              <div className="bg-black min-h-48 max-h-96 overflow-y-auto">
                {camerasLoading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="text-gray-400 text-sm">
                      Loading cameras...
                    </div>
                  </div>
                ) : cameras.length > 0 ? (
                  <div className="p-3 space-y-2">
                    {cameras.map((camera) => {
                      if (
                        camera.position_x === null ||
                        camera.position_y === null
                      ) {
                        return (
                          <div
                            key={camera.id}
                            draggable={editMode}
                            onDragStart={(e) => handleDragStart(e, camera)}
                            onDragEnd={handleDragEnd}
                            className={`flex items-center gap-3 p-2 bg-[#3a3a3a] rounded-lg hover:bg-[#4a4a4a] transition-colors group ${
                              editMode ? "cursor-move" : "cursor-default"
                            }`}
                          >
                            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                              {camera.camera_type === "360" ? (
                                <span className="text-white text-xs font-bold">
                                  360
                                </span>
                              ) : (
                                <span className="text-white text-xs">📹</span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-white text-sm font-medium truncate">
                                {camera.name}
                              </div>
                              {/* <div className="text-gray-400 text-xs truncate">
                                 {camera.ip}:{camera.port}
                               </div> */}
                            </div>
                            {/* {camera.live_stream && (
                               <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                             )} */}

                            {/* Delete Button */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteCamera(camera.id);
                              }}
                              className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                              title="Delete camera"
                            >
                              ×
                            </button>
                          </div>
                        );
                      } else {
                        return null;
                      }
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-48">
                    <div className="text-center text-gray-500">
                      <div className="text-sm">No cameras added yet</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Image Display */}
        <div className="flex-1 w-full bg-black flex items-center justify-center p-4">
          {patrol.floor_image ? (
            <div
              className="relative w-full h-full"
              onDragOver={editMode ? handleDragOver : undefined}
              onDrop={editMode ? handleDrop : undefined}
              onDragLeave={editMode ? handleDragLeave : undefined}
            >
              <img
                src={`http://localhost:5000${patrol.floor_image}`}
                alt={`${patrol.name} floor plan`}
                className="w-full h-full"
                draggable={false}
              />

              {/* Positioned Cameras */}
              {cameras.map((camera) => {
                const position = cameraPositions[camera.id];
                if (!position) return null;

                return (
                  <div
                    key={`position-${camera.id}`}
                    className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
                    style={{
                      left: `${position.x}%`,
                      top: `${position.y}%`,
                    }}
                  >
                    <div className="relative">
                      <div
                        draggable={editMode}
                        onClick={() => {
                          if (!editMode) {
                            setCamera(camera);
                            setShowPlayerModal(true);
                          }
                        }}
                        onDragStart={(e) => handleCameraDragStart(e, camera)}
                        onDragEnd={handleCameraDragEnd}
                        className={`w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center shadow-lg border-2 border-white transition-all ${
                          editMode
                            ? "hover:bg-blue-600 hover:scale-110 cursor-move"
                            : "cursor-default"
                        }`}
                        onContextMenu={
                          editMode
                            ? (e) => handleContextMenu(e, camera.id)
                            : undefined
                        }
                        title={
                          editMode
                            ? "Drag to move camera position"
                            : "Camera position"
                        }
                      >
                        {camera.camera_type === "360" ? (
                          <span className="text-white text-xs font-bold">
                            360
                          </span>
                        ) : (
                          <span className="text-white text-xs">📹</span>
                        )}
                      </div>

                      {/* Remove Button - only show in edit mode */}
                      {editMode && (
                        <button
                          onClick={() => {
                            handleRemoveCamera(camera.id);
                          }}
                          className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                          title="Remove camera from image"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                      {camera.name}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-gray-400">
              <div className="text-6xl mb-4">📷</div>
              <div className="text-xl">No floor plan image available</div>
            </div>
          )}
        </div>
      </div>

      {/* Camera Creation Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#3a3a3a] rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-[#5a5a5a] px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center">
                <span className="text-white text-lg font-light">+</span>
              </div>
              <h2 className="text-white text-xl font-bold">
                Create a new camera
              </h2>
            </div>
            <div className="px-6 pt-4 pb-2 flex gap-6 items-center">
              <span className="text-white text-sm font-semibold">Type:</span>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="deviceType"
                  value="camera"
                  checked={cameraForm.deviceType === "camera"}
                  onChange={handleCameraFormChange}
                  className="accent-blue-500"
                />
                <span className="text-white text-sm">Camera</span>
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  name="deviceType"
                  value="video"
                  checked={cameraForm.deviceType === "video"}
                  onChange={handleCameraFormChange}
                  className="accent-blue-500"
                />
                <span className="text-white text-sm">Video</span>
              </label>
            </div>
            {cameraForm.deviceType === "camera" ? (
              <form className="p-6 space-y-4">
                {/* Camera Name */}
                <div>
                  <input
                    type="text"
                    name="name"
                    value={cameraForm.name}
                    onChange={handleCameraFormChange}
                    placeholder="Camera name"
                    className="w-full px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                  />
                </div>

                {/* IP and Port */}
                <div className="flex gap-4">
                  <div className="flex-1">
                    <input
                      type="text"
                      name="ip"
                      value={cameraForm.ip}
                      onChange={handleCameraFormChange}
                      placeholder="IP"
                      className="w-full px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-white text-sm">Port :</span>
                    <input
                      type="text"
                      name="port"
                      value={cameraForm.port}
                      onChange={handleCameraFormChange}
                      className="w-20 px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* External Link */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    name="externalLink"
                    value={cameraForm.externalLink}
                    onChange={handleCameraFormChange}
                    placeholder="External link"
                    className="flex-1 px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="text-gray-400 hover:text-white transition-colors p-1"
                  >
                    <FiCopy size={16} />
                  </button>
                </div>

                {/* Account */}
                <div>
                  <input
                    type="text"
                    name="account"
                    value={cameraForm.account}
                    onChange={handleCameraFormChange}
                    placeholder="Account"
                    className="w-full px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                  />
                </div>

                {/* Password */}
                <div className="flex items-center gap-2">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={cameraForm.password}
                    onChange={handleCameraFormChange}
                    placeholder="Password"
                    className="flex-1 px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-400 hover:text-white transition-colors p-1"
                  >
                    {showPassword ? (
                      <FiEyeOff size={16} />
                    ) : (
                      <FiEye size={16} />
                    )}
                  </button>
                </div>

                {/* Camera Type */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      id="360-camera"
                      name="cameraType"
                      value="360"
                      checked={cameraForm.cameraType === "360"}
                      onChange={handleCameraFormChange}
                      className="w-4 h-4 text-green-500 bg-transparent border-gray-500 focus:ring-green-500"
                    />
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">
                          360
                        </span>
                      </div>
                      <label htmlFor="360-camera" className="text-white">
                        360 Camera
                      </label>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      id="normal-camera"
                      name="cameraType"
                      value="normal"
                      checked={cameraForm.cameraType === "normal"}
                      onChange={handleCameraFormChange}
                      className="w-4 h-4 text-blue-500 bg-transparent border-gray-500 focus:ring-blue-500"
                    />
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-500 rounded flex items-center justify-center">
                        <span className="text-white text-xs">📹</span>
                      </div>
                      <label htmlFor="normal-camera" className="text-white">
                        Normal Camera
                      </label>
                    </div>
                  </div>
                </div>

                {/* Live Stream Checkbox */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="live-stream"
                    name="liveStream"
                    checked={cameraForm.liveStream}
                    onChange={handleCameraFormChange}
                    className="w-4 h-4 text-green-500 bg-transparent border-gray-500 rounded focus:ring-green-500"
                  />
                  <label htmlFor="live-stream" className="text-white">
                    Live Stream
                  </label>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCameraModal(false)}
                    className="flex-1 border border-white text-white font-semibold py-3 px-6 rounded-lg hover:bg-white hover:text-black transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCamera}
                    className="flex-1 border border-green-500 text-green-500 font-semibold py-3 px-6 rounded-lg hover:bg-green-500 hover:text-white transition-colors duration-200"
                  >
                    Apply
                  </button>
                </div>
              </form>
            ) : (
              <form className="p-6 space-y-4">
                <div>
                  <input
                    type="text"
                    name="name"
                    placeholder="Video name"
                    value={cameraForm.name}
                    onChange={handleCameraFormChange}
                    className="w-full px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    className="block text-white text-sm mb-2"
                    htmlFor="video-file"
                  >
                    Upload Video
                  </label>
                  <input
                    type="file"
                    id="video-file"
                    name="videoFile"
                    accept="video/*"
                    className="w-full px-3 py-2 bg-transparent border-b border-gray-500 text-white placeholder-gray-400 focus:border-white focus:outline-none file:text-white file:bg-gray-700 file:border-none file:px-4 file:py-2"
                    onChange={handleCameraFormChange}
                  />
                </div>

                {/* Is 360 Stream Checkbox */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_360_stream"
                    name="is_360_stream"
                    checked={cameraForm.is_360_stream}
                    onChange={handleCameraFormChange}
                    className="w-4 h-4 text-green-500 bg-transparent border-gray-500 rounded focus:ring-green-500"
                  />
                  <label htmlFor="is_360_stream" className="text-white">
                    Is 360 Stream
                  </label>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCameraModal(false)}
                    className="flex-1 border border-white text-white font-semibold py-3 px-6 rounded-lg hover:bg-white hover:text-black transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyVideo}
                    className="flex-1 border border-green-500 text-green-500 font-semibold py-3 px-6 rounded-lg hover:bg-green-500 hover:text-white transition-colors duration-200"
                  >
                    Apply
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      <PlayerModal
        open={showPlayerModal}
        onClose={() => setShowPlayerModal(false)}
        camera={camera}
      />
    </div>
  );
}

export default CameraView;
