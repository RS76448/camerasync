import { useState } from "react";
import "./App.css";
import axios from "axios";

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
    <div className="App">
      <header className="App-header">
        <h1>Patrol Module</h1>
        <p>React + Node.js Application</p>
      </header>

      <main className="App-main">
        <div className="card">
          <button onClick={fetchData} disabled={loading}>
            {loading ? "Loading..." : "Fetch Data from API"}
          </button>

          {error && (
            <div className="error">
              <p>Error: {error}</p>
            </div>
          )}

          {data && (
            <div className="data-container">
              <h2>API Response:</h2>
              <pre>{JSON.stringify(data, null, 2)}</pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
