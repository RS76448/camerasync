import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiCopy, FiEye, FiEyeOff } from "react-icons/fi";

function CameraView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patrol, setPatrol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [camerasLoading, setCamerasLoading] = useState(false);
  const [cameraForm, setCameraForm] = useState({
    name: "",
    ip: "",
    port: "80",
    externalLink: "",
    account: "",
    password: "",
    cameraType: "360",
    liveStream: false,
  });
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const fetchPatrol = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`/api/patrols/${id}`);
        setPatrol(response.data.data);
      } catch (err) {
        setError(err.response?.data?.error || "Patrol not found");
      } finally {
        setLoading(false);
      }
    };

    const fetchCameras = async () => {
      try {
        setCamerasLoading(true);
        const response = await axios.get(`/api/cameras/patrol/${id}`);
        setCameras(response.data.data);
      } catch (err) {
        console.error("Error fetching cameras:", err);
        setCameras([]);
      } finally {
        setCamerasLoading(false);
      }
    };

    if (id) {
      fetchPatrol();
      fetchCameras();
    }
  }, [id]);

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
      };

      // Call the API to create camera
      const createResponse = await axios.post("/api/cameras", cameraData);

      if (createResponse.data.success) {
        console.log("Camera created successfully:", createResponse.data);
        setShowCameraModal(false);

        // Reset form
        setCameraForm({
          name: "",
          ip: "",
          port: "80",
          externalLink: "",
          account: "",
          password: "",
          cameraType: "360",
          liveStream: false,
        });

        // You could add a success notification here
        alert("Camera created successfully!");

        // Refresh cameras list
        const camerasResponse = await axios.get(`/api/cameras/patrol/${id}`);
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
      <div className="w-full bg-[#3a3a3a] px-6 py-4 border-b border-gray-600">
        <h2 className="text-white text-lg font-semibold">{patrol.name}</h2>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <div className="w-80 bg-[#3a3a3a] border-r border-gray-600 flex flex-col">
          {/* New Camera Section */}
          <div className="p-6">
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
                    {cameras.map((camera) => (
                      <div
                        key={camera.id}
                        className="flex items-center gap-3 p-2 bg-[#3a3a3a] rounded-lg hover:bg-[#4a4a4a] transition-colors cursor-pointer"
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
                          <div className="text-gray-400 text-xs truncate">
                            {camera.ip}:{camera.port}
                          </div>
                        </div>
                        {camera.live_stream && (
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        )}
                      </div>
                    ))}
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
            <div className="relative w-full h-full">
              <img
                src={`http://localhost:5000${patrol.floor_image}`}
                alt={`${patrol.name} floor plan`}
                className="w-full h-full object-contain"
                draggable={false}
              />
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

            {/* Form */}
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
                  {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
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
                      <span className="text-white text-xs font-bold">360</span>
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
          </div>
        </div>
      )}
    </div>
  );
}

export default CameraView;
