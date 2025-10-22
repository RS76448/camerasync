import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import PatrolList from "./components/PatrolList";
import CameraView from "./components/CameraView";
import PatrolEdit from "./components/PatrolEdit";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<PatrolList />} />
        <Route path="/edit/camera/:id" element={<CameraView />} />
        <Route path="/edit/patrol/:id" element={<PatrolEdit />} />
      </Routes>
    </Router>
  );
}

export default App;
