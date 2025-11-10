import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./store";
import PatrolList from "./components/PatrolList";
import CameraView from "./components/CameraView";
import PatrolEdit from "./components/PatrolEdit";
import ThreeDViewer from "./components/ThreeDViewer";
import PatrolView from "./components/PatrolView";

function App() {
  return (
    <Provider store={store}>
      <Router>
        <Routes>
          <Route path="/" element={<PatrolList />} />
          <Route path="/edit/camera/:id" element={<CameraView />} />
          <Route path="/edit/patrol/:id" element={<PatrolEdit />} />
          <Route path="/3d-viewer" element={<ThreeDViewer />} />
          <Route path="/patrol-view/:id" element={<PatrolView />} />
        </Routes>
      </Router>
    </Provider>
  );
}

export default App;
