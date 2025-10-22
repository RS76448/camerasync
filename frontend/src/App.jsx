import { useState } from "react";
import axios from "axios";
import PatrolList from "./components/PatrolList";

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/data");
      setData(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-purple-800 text-white py-12 px-8 shadow-lg">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl font-bold mb-2">Patrol Module</h1>
          <p className="text-xl opacity-90">
            React + Node.js + MySQL Application
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center px-4 py-8 w-full">
        {/* Database-backed Patrol List */}
        <PatrolList />

        {/* Sample API Test */}
        <div className="mt-8 w-full max-w-7xl bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            Test Sample API
          </h3>
          <button
            onClick={fetchData}
            disabled={loading}
            className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold py-3 px-6 rounded-lg hover:shadow-lg hover:-translate-y-0.5 transform transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
          >
            {loading ? "Loading..." : "Fetch Sample Data"}
          </button>

          {error && (
            <div className="mt-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
              <p className="text-red-700">Error: {error}</p>
            </div>
          )}

          {data && (
            <div className="mt-6">
              <h4 className="text-lg font-semibold text-gray-800 mb-2">
                API Response:
              </h4>
              <pre className="bg-gray-100 p-4 rounded-lg overflow-x-auto text-sm leading-relaxed">
                {JSON.stringify(data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
