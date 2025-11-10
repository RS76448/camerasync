import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PatrolForm from "./PatrolForm";
import { FiEdit2, FiTrash2, FiSliders, FiCamera } from "react-icons/fi";
import axiosInstance from "../services/axiosConfig"; // Use configured axios
function PatrolList() {
  const navigate = useNavigate();
  const [patrols, setPatrols] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingPatrol, setEditingPatrol] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchPatrols = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get('/api/patrols');
      setPatrols(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatrols();
  }, []);

  const handleCreateClick = () => {
    setEditingPatrol(null);
    setShowForm(true);
  };

  const handleEditClick = (patrol) => {
    setEditingPatrol(patrol);
    setShowForm(true);
  };

  const handleDeleteClick = (patrol) => {
    setDeleteConfirm(patrol);
  };

  const handleDeleteConfirm = async () => {
    try {
      await axiosInstance.delete(`/api/patrols/${deleteConfirm.id}`);
      setDeleteConfirm(null);
      fetchPatrols();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingPatrol(null);
    fetchPatrols();
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingPatrol(null);
  };

  const handleCameraClick = (patrolId) => {
    navigate(`/edit/camera/${patrolId}`);
  };

  const handlePatrolClick = (patrolId) => {
    navigate(`/edit/patrol/${patrolId}`);
  };

  return (
    <div className="w-full h-screen bg-[#2a2a2a] px-6 py-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-900 border-l-4 border-red-500 p-4 rounded mb-6">
          <p className="text-red-200 font-semibold">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-12 text-gray-400 text-lg">
          Loading patrols...
        </div>
      )}

      {/* Patrol Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
        {/* New Factory Card */}
        <div
          onClick={handleCreateClick}
          className="bg-[#3a3a3a] rounded-lg overflow-hidden cursor-pointer hover:bg-[#444] transition-colors duration-200 group"
        >
          <div className="bg-[#4a4a4a] px-3 py-2">
            <h3 className="text-white text-sm font-medium">New Factory</h3>
          </div>
          <div className="bg-black h-48 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
              <span className="text-white text-4xl font-light">+</span>
            </div>
          </div>
        </div>

        {/* Existing Patrol Cards */}
        {!loading &&
          patrols.map((patrol) => (
            <div
              key={patrol.id}
              className="bg-[#3a3a3a] rounded-lg overflow-hidden hover:bg-[#444] transition-colors duration-200 group relative"
            >
              <div className="bg-[#4a4a4a] px-3 py-2 flex justify-between items-center">
                <h3 className="text-white text-sm font-medium truncate pr-2">
                  {patrol.name}
                </h3>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0">
                  <button
                    onClick={() => handleEditClick(patrol)}
                    className="text-blue-400 hover:text-blue-300 transition-colors"
                    title="Edit"
                  >
                    <FiEdit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(patrol)}
                    className="text-red-400 hover:text-red-300 transition-colors"
                    title="Delete"
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="bg-black h-48 flex items-center justify-center p-3 relative group/image">
                {patrol.floor_image ? (
                  <>
                    <img
                      src={`http://localhost:5000${patrol.floor_image}`}
                      alt={patrol.name}
                      className="max-w-full max-h-full object-contain"
                    />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/image:opacity-100 transition-opacity duration-200">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleCameraClick(patrol.id)}
                          className="bg-white bg-opacity-90 p-3 rounded-lg shadow-lg border-2 border-gray-200 hover:bg-opacity-100 transition-all duration-200"
                          title="View Camera"
                        >
                          <FiCamera size={22} className="text-gray-800" />
                        </button>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handlePatrolClick(patrol.id)}
                            className="bg-white bg-opacity-90 p-3 rounded-lg shadow-lg border-2 border-gray-200 hover:bg-opacity-100 transition-all duration-200"
                            title="View Floor Plan"
                          >
                            <FiSliders size={22} className="text-gray-800" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-gray-600 text-xs">No floor plan</div>
                )}
              </div>
            </div>
          ))}
      </div>

      {/* Create/Edit Form Modal */}
      {showForm && (
        <PatrolForm
          patrol={editingPatrol}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Confirm Delete
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete patrol &quot;
              <span className="font-semibold">{deleteConfirm.name}</span>&quot;?
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 bg-red-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-600 transition-colors duration-200"
              >
                Delete
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors duration-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PatrolList;
