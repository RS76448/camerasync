import PropTypes from "prop-types";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ThreeDViewer from "./ThreeDViewer";

function PlayerModal({ open = false, onClose, camera }) {
  if (!open) return null;
  console.log("camera==>in PlayerModal", camera);
  let cameraurl, camera_name;

  if (camera.camera_type === "video") {
    cameraurl = camera.external_link;
    camera_name = camera.name;
  } else {
    cameraurl = camera.external_link;
    camera_name = camera.name.split(" ").join("_");
  }
  return (
    <Dialog open={open} onClose={onClose} fullScreen>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <span className=" text-2xl font-bold">{camera.name}</span>
          <IconButton onClick={onClose} color="inherit">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent>
        <ThreeDViewer
          url={cameraurl}
          cam_name={camera_name}
          camera_id={camera.id}
          is_360_stream={camera.is_360_stream === 1 ? true : false}
        />
        {/* <DialogContentText>{camera.external_link}</DialogContentText> */}
      </DialogContent>
    </Dialog>
  );
}

PlayerModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  camera: PropTypes.object.isRequired,
};

export default PlayerModal;
