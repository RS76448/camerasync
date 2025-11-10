import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axiosInstance from "../services/axiosConfig"; // Use configured axios
import { FiArrowLeft } from "react-icons/fi";
import PlayerModal from "./PlayerModal";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";

function PatrolEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patrol, setPatrol] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cameras, setCameras] = useState([]);
  const [camerasLoading, setCamerasLoading] = useState(false);
  const [cameraPositions, setCameraPositions] = useState({});
  const [selectedCameras, setSelectedCameras] = useState([]);
  const [lines, setLines] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [camera, setCamera] = useState({});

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

    const fetchCameras = async () => {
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
    };

    const fetchLines = async () => {
      try {
        const response = await axiosInstance.get(`/api/patrol-lines/patrol/${id}`);
        if (response.data.success && response.data.data.lines) {
          setLines(response.data.data.lines);
          console.log("Loaded existing lines:", response.data.data.lines);
        }
      } catch (err) {
        console.log(
          "No existing lines found or error loading lines:",
          err.message
        );
        // This is expected if no lines exist yet
      }
    };

    if (id) {
      fetchPatrol();
      fetchCameras();
      fetchLines();
    }
  }, [id]);

  const handleBack = () => {
    navigate(-1);
  };

  const handleCameraClick = (cameraId) => {
    // Only allow camera selection in edit mode
    if (!editMode) return;

    setSelectedCameras((prev) => {
      if (prev.includes(cameraId)) {
        // If camera is already selected, deselect it
        return prev.filter((id) => id !== cameraId);
      } else if (prev.length === 0) {
        // If no cameras selected, select this one
        return [cameraId];
      } else if (prev.length === 1) {
        // If one camera selected, select this one and draw line
        const newLine = {
          id: `${prev[0]}-${cameraId}`,
          from: prev[0],
          to: cameraId,
          // Don't store static positions - use current camera positions dynamically
        };

        // Check if this exact line already exists to prevent duplicates
        setLines((prevLines) => {
          const lineExists = prevLines.some(
            (line) => line.from === newLine.from && line.to === newLine.to
          );

          if (lineExists) {
            // console.log("Exact line already exists, not adding duplicate");
            return prevLines;
          }

          return [...prevLines, newLine];
        });

        // Clear selection after line creation
        return [];
      } else {
        // If multiple cameras selected, reset and select this one
        return [cameraId];
      }
    });
  };

  //   useEffect(() => {
  //     console.log("Lines data updated:", lines);
  //   }, [lines]);

  // Clean up duplicate lines on component mount
  useEffect(() => {
    if (lines.length > 0) {
      const uniqueLines = removeDuplicateLines(lines);
      if (uniqueLines.length !== lines.length) {
        console.log(
          `Removed ${lines.length - uniqueLines.length} duplicate lines`
        );
        setLines(uniqueLines);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  const clearSelection = () => {
    setSelectedCameras([]);
  };

  const removeLine = (lineId) => {
    setLines((prevLines) => prevLines.filter((line) => line.id !== lineId));
    console.log(`Removed line: ${lineId}`);
  };

  const handleSave = async () => {
    setEditMode(!editMode);
    try {
      // Save lines without position data - positions will be calculated dynamically
      const linesToSave = lines.map((line) => ({
        id: line.id,
        from: line.from,
        to: line.to,
      }));

      const response = await axiosInstance.post(`/api/patrol-lines/patrol/${id}`, {
        lines: linesToSave,
      });

      if (response.data.success) {
        alert(`Saved successfully!`);
      } else {
        throw new Error(response.data.error || "Failed to save lines");
      }
    } catch (error) {
      console.error("Error saving lines:", error);
      alert(
        "Error saving lines: " + (error.response?.data?.error || error.message)
      );
    }
  };

  // Function to remove duplicate lines (exact duplicates only)
  const removeDuplicateLines = (linesArray) => {
    const uniqueLines = [];
    const seen = new Set();

    linesArray.forEach((line) => {
      // Create a unique key for the exact line direction
      const key = `${line.from}-${line.to}`;

      if (!seen.has(key)) {
        seen.add(key);
        uniqueLines.push(line);
      }
    });

    return uniqueLines;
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

        <div className="flex items-center gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setEditMode(!editMode);
                if (editMode) {
                  // Clear selection when exiting edit mode
                  setSelectedCameras([]);
                }
              }}
              className={`px-4 py-2 rounded text-sm transition-colors font-semibold ${
                editMode
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-gray-600 text-white hover:bg-gray-700"
              }`}
            >
              {editMode ? "Exit Edit" : "Edit"}
            </button>
            {editMode && (
              <button
                onClick={handleSave}
                className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 transition-colors font-semibold"
              >
                Save
              </button>
            )}
            {!editMode && (
              <button
                //onClick={() => setShowPlayerModal(true)}
                onClick={() => navigate(`/patrol-view/${id}`)}
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 transition-colors font-semibold"
              >
                <PlayArrowIcon />
                {/* Play Patrol */}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Image Display */}
      <div className="flex-1 w-full bg-black flex items-center justify-center p-4">
        {patrol.floor_image ? (
          <div className="relative h-full" onClick={clearSelection}>
            <img
              src={`http://localhost:5000${patrol.floor_image}`}
              alt={`${patrol.name} floor plan`}
              className="w-full h-full max-h-[80vh]"
              draggable={false}
            />

            {/* Positioned Cameras */}
            {cameras.map((camera) => {
              const position = cameraPositions[camera.id];
              if (!position) return null;

              // Check if this camera is the starting point of the first line
              const isFirstLineStart =
                lines.length > 0 && lines[0].from === camera.id;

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
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCameraClick(camera.id);
                      }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 transition-all ${
                        !editMode
                          ? "bg-gray-500 border-gray-400 cursor-default"
                          : selectedCameras.includes(camera.id)
                          ? "bg-yellow-500 border-yellow-300 scale-110 cursor-pointer"
                          : "bg-blue-500 border-white hover:bg-blue-600 hover:scale-105 cursor-pointer"
                      }`}
                    >
                      {camera.camera_type === "360" ? (
                        <span className="text-white text-xs font-bold">
                          360
                        </span>
                      ) : (
                        <span className="text-white text-xs">📹</span>
                      )}
                    </div>

                    {/* Flag icon for first line starting camera */}
                    {isFirstLineStart && (
                      <div className="absolute -top-2 -right-2 w-6 h-4  rounded-sm flex items-center justify-center shadow-lg">
                        <span className="text-white text-4xl">🏁</span>
                      </div>
                    )}
                  </div>

                  <div className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-75 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                    {camera.name}
                  </div>
                </div>
              );
            })}

            {/* Lines between cameras */}
            {lines.length > 0 && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {/* Define arrow marker */}
                <defs>
                  <marker
                    id="arrowhead"
                    markerWidth="10"
                    markerHeight="7"
                    refX="9"
                    refY="3.5"
                    orient="auto"
                  >
                    <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
                  </marker>
                </defs>

                {lines.map((line, index) => {
                  // Get current camera positions dynamically
                  const fromPos = cameraPositions[line.from];
                  const toPos = cameraPositions[line.to];

                  // Skip if either camera position is not available
                  if (!fromPos || !toPos) return null;

                  // Calculate midpoint for the remove button
                  const midX =
                    (parseFloat(fromPos.x) + parseFloat(toPos.x)) / 2;
                  const midY =
                    (parseFloat(fromPos.y) + parseFloat(toPos.y)) / 2;

                  return (
                    <g key={index} className="line-group">
                      <line
                        x1={`${fromPos.x}%`}
                        y1={`${fromPos.y}%`}
                        x2={`${toPos.x}%`}
                        y2={`${toPos.y}%`}
                        stroke="#3b82f6"
                        strokeWidth="2"
                        strokeDasharray="5,5"
                        markerEnd="url(#arrowhead)"
                        className="animate-pulse pointer-events-none"
                      />

                      {/* Remove button at midpoint - only show in edit mode */}
                      {editMode ? (
                        <g
                          className="line-remove-button pointer-events-auto"
                          style={{ opacity: 0.8 }}
                          onMouseEnter={(e) => (e.target.style.opacity = 1)}
                          onMouseLeave={(e) => (e.target.style.opacity = 0.8)}
                        >
                          <circle
                            cx={`${midX}%`}
                            cy={`${midY}%`}
                            r="16"
                            fill="#ef4444"
                            stroke="#ffffff"
                            strokeWidth="3"
                            className="cursor-pointer"
                            onClick={() => removeLine(line.id)}
                          />
                          <text
                            x={`${midX}%`}
                            y={`${midY}%`}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="white"
                            fontSize="16"
                            fontWeight="bold"
                            className="pointer-events-none"
                          >
                            ×
                          </text>
                        </g>
                      ) : (
                        <g
                          className="line-remove-button pointer-events-auto"
                          style={{ opacity: 0.8 }}
                          onMouseEnter={(e) => (e.target.style.opacity = 1)}
                          onMouseLeave={(e) => (e.target.style.opacity = 0.8)}
                        >
                          <circle
                            cx={`${midX}%`}
                            cy={`${midY}%`}
                            r="16"
                            fill="#3b82f6"
                            stroke="#ffffff"
                            strokeWidth="3"
                            className="cursor-pointer"
                          />
                          <text
                            x={`${midX}%`}
                            y={`${midY}%`}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="white"
                            fontSize="16"
                            fontWeight="bold"
                            className="pointer-events-none"
                          >
                            {index + 1}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}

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
      <PlayerModal
        open={showPlayerModal}
        onClose={() => setShowPlayerModal(false)}
        camera={camera}
      />
    </div>
  );
}

export default PatrolEdit;
