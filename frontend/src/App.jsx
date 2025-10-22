import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PatrolList from "./components/PatrolList";
import CameraView from "./components/CameraView";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<PatrolList />} />
        <Route path="/edit/camera/:id" element={<CameraView />} />
      </Routes>
    </Router>
  );
}

export default App;
