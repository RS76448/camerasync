import { useState, useEffect } from "react";
import axios from "axios";

function PatrolList() {
  const [patrols, setPatrols] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPatrols = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/patrols");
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

  const getStatusStyles = (status) => {
    const styles = {
      pending: "bg-orange-500",
      active: "bg-green-500",
      completed: "bg-blue-500",
      cancelled: "bg-red-500",
    };
    return styles[status] || "bg-gray-500";
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <h2 className="text-3xl font-bold text-gray-800">Patrol Records</h2>
        <button
          onClick={fetchPatrols}
          disabled={loading}
          className="min-w-[120px] bg-purple-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-purple-700 hover:shadow-lg hover:-translate-y-0.5 transform transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg mb-8 shadow-sm">
          <p className="text-red-700 font-semibold mb-2">Error: {error}</p>
          <p className="text-red-600 text-sm opacity-80">
            Make sure the backend server is running and database is connected.
          </p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="text-center py-12 text-gray-600 text-lg">
          Loading patrols...
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && patrols.length === 0 && (
        <div className="text-center py-12 text-gray-500 text-lg">
          <p>No patrol records found.</p>
        </div>
      )}

      {/* Patrol Grid */}
      {!loading && !error && patrols.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {patrols.map((patrol) => (
            <div
              key={patrol.id}
              className="bg-white rounded-xl shadow-md hover:shadow-xl hover:-translate-y-1 transform transition-all duration-200 overflow-hidden"
            >
              {/* Card Header */}
              <div className="bg-gradient-to-r from-purple-600 to-purple-800 px-6 py-4 flex justify-between items-center">
                <h3 className="text-white text-xl font-semibold truncate">
                  {patrol.name}
                </h3>
                <span
                  className={`${getStatusStyles(
                    patrol.status
                  )} text-white text-sm font-semibold px-3 py-1 rounded-full capitalize`}
                >
                  {patrol.status}
                </span>
              </div>

              {/* Card Body */}
              <div className="p-6 space-y-4">
                <div className="flex gap-2">
                  <span className="font-semibold text-gray-700 min-w-[80px]">
                    Location:
                  </span>
                  <span className="text-gray-800">{patrol.location}</span>
                </div>

                {patrol.notes && (
                  <div className="flex gap-2">
                    <span className="font-semibold text-gray-700 min-w-[80px]">
                      Notes:
                    </span>
                    <span className="text-gray-800 flex-1">{patrol.notes}</span>
                  </div>
                )}

                <div className="flex gap-2">
                  <span className="font-semibold text-gray-700 min-w-[80px]">
                    Created:
                  </span>
                  <span className="text-gray-600 text-sm">
                    {new Date(patrol.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PatrolList;
