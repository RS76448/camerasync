import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiArrowLeft } from "react-icons/fi";

function PatrolEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patrol, setPatrol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cameras, setCameras] = useState([]);
  const [camerasLoading, setCamerasLoading] = useState(false);
  const [cameraPositions, setCameraPositions] = useState({});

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
    };

    if (id) {
      fetchPatrol();
      fetchCameras();
    }
  }, [id]);

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="w-full h-screen bg-[#2a2a2a] flex items-center justify-center">
        <div className="text-white text-xl">Loading patrol...</div>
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
      {/* Header */}
      <div className="w-full bg-[#3a3a3a] px-6 py-4 border-b border-gray-600 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBack}
            className="text-white hover:text-purple-400 transition-colors p-2"
            title="Go Back"
          >
            <FiArrowLeft size={24} />
          </button>
          <div>
            <h1 className="text-white text-xl font-bold">{patrol.name}</h1>
            <p className="text-gray-400 text-sm">{patrol.location}</p>
          </div>
        </div>

        <div className="text-white text-sm">
          {cameras.length} Camera{cameras.length !== 1 ? "s" : ""} •{" "}
          {Object.keys(cameraPositions).length} Positioned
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

            {/* Positioned Cameras */}
            {cameras.map((camera) => {
              const position = cameraPositions[camera.id];
              if (!position) return null;

              return (
                <div
                  key={`position-${camera.id}`}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                  }}
                >
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center shadow-lg border-2 border-white">
                      {camera.camera_type === "360" ? (
                        <span className="text-white text-xs font-bold">
                          360
                        </span>
                      ) : (
                        <span className="text-white text-xs">📹</span>
                      )}
                    </div>
                  </div>

                  <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                    {camera.name}
                  </div>
                </div>
              );
            })}

            {/* Loading overlay for cameras */}
            {camerasLoading && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <div className="text-white text-lg">Loading cameras...</div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-gray-400">
            <div className="text-6xl mb-4">📷</div>
            <div className="text-xl">No floor plan image available</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PatrolEdit;
