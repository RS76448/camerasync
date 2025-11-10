import { useState, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowBack, NavigateBefore, NavigateNext, PlayArrow, Pause, } from "@mui/icons-material";
import { IconButton, Typography,Box,CircularProgress } from "@mui/material";
import Camera360Wrapper from "./Camera360Wrapper";
import axiosInstance, { hostname } from "../services/axiosConfig"; // Use configured axios
const PatrolView = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [camearaData, setCamearaData] = useState({});
  const [patrolIndex, setPatrolIndex] = useState(0);
  const [patrolDummyData, setPatrolDummyData] = useState([]);
  const [isPatrolPlaying, setIsPatrolPlaying] = useState(true);
  const[loader,setLoader]=useState(true)
  
  console.log("patrolIndex==>in PatrolView",patrolIndex);

  // 📡 Handle starting stream
  const handleSubmit = useCallback(
   
    async (url, cam_name, camera_id, is_360_stream) => {
      setLoader(true);
      let playbackType = getStreamType(url);
     

      if (!url?.trim() || !cam_name?.trim()) {
        alert("Please fill in both RTSP URL and Stream Name");
        return;
      }

      const payload = { rtspUrl: url, streamName: cam_name };

      try {
        let response = url.includes(".mp4")
          ? (() => {
            setLoader(false);
              // setPlaybackType("mp4");
              return { mp4Url: url };
            })()
          : await axiosInstance.post(
              '/api/mediaMTXStreamer/start-stream',
              payload
            );
       
        setCamearaData({
          id: camera_id,
          streamname: `${cam_name}_${camera_id}`,
          name: `${cam_name}_${camera_id}`,
          startAngle: patrolDummyData[patrolIndex].startAngle,
          endAngle: patrolDummyData[patrolIndex].endAngle,
          rotationSpeed: patrolDummyData[patrolIndex].rotationSpeed,
          duration: patrolDummyData[patrolIndex].duration,
          webrtcUrl: response?.data?.playback?.webrtc,
          hlsUrl: response?.data?.playback?.hls,
          mp4Url: response?.mp4Url,
          is_360_stream: patrolDummyData[patrolIndex].is_360_stream === 1 ? true : false,
          playbackType: playbackType,
        });
      } catch (error) {
        setLoader(false);
        console.error("Error starting stream:", error);
        alert(
          "Failed to start stream. Please check your RTSP URL and try again."
        );
      }
    },
    [patrolDummyData, patrolIndex]
  );

  const getStreamType = (url) => {
    // Ensure url is a string and not null/undefined
    if (!url || typeof url !== "string") {
      console.warn("getStreamType: Invalid URL provided:", url);

      return "webrtc"; // Default fallback
    }

    if (
      url.includes("/whep") ||
      url.includes("webrtc") ||
      url.includes("rtsp://")
    ) {
      return "webrtc";
    } else if (url.includes(".m3u8")) {
      return "hls";
    } else if (url.includes(".mp4")) {
      return "mp4";
    } else {
      return "hls"; // Default fallback
    }
  };
  useEffect(() => {
    if (patrolDummyData.length > 0) {
      handleSubmit(
        patrolDummyData?.[patrolIndex]?.url,
        patrolDummyData?.[patrolIndex]?.cam_name,
        patrolDummyData?.[patrolIndex]?.camera_id,
        patrolDummyData?.[patrolIndex]?.is_360_stream
      );
    }
  }, [patrolIndex, patrolDummyData]);

  useEffect(() => {
    const fetchPatrolData = async () => {
      if (!id) return;

      try {
        let response = await axiosInstance.get(
          `/api/patrol-lines/patrol/${id}/with-cameras`
        );
        setPatrolDummyData([
          {
            "url": "rtsp://192.168.0.13:554/streaming",
            "cam_name": "cam1",
            "camera_id": 7,
            "is_360_stream": 1,
            "startAngle": 0,
            "endAngle": 180,
            "rotationSpeed": 3,
            "duration":false
          },
          {
            "url": "http://localhost:3000/api/videos/video-1761819907527-379980851.mp4",
            "cam_name": "360 video",
            "camera_id": 5,
            "is_360_stream": 1,
            "startAngle":'',
            "endAngle": '',
            "rotationSpeed": 5,
            "duration": 10
          },
          {
            "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
            "cam_name": "flat video",
            "camera_id": 6,
            "is_360_stream": 0,
            "startAngle":'',
            "endAngle": '',
            "rotationSpeed": 3,
            "duration": 10
          }
        ]);
      } catch (error) {
        console.error("Error fetching patrol data:", error);
      }
    };

    fetchPatrolData();
  }, [id]);

  const handleBack = useCallback(() => navigate(-1), [navigate]);
  const handlePreviousPatrol = useCallback(
    () => setPatrolIndex((prev) => Math.max(0, prev - 1)),
    []
  );
  const handleNextPatrol =() =>{
      if(patrolIndex===patrolDummyData.length-1){
       
        setPatrolIndex(0);
      }else{
        setPatrolIndex(prev=>prev+1);
      }
    }
     

  return (
    <div className="flex flex-col h-screen bg-black">
      {/* Header */}
      <div className="flex items-center px-6 py-4 bg-neutral-900 border-b border-white/10 z-10">
        <IconButton
          onClick={handleBack}
          sx={{
            color: "white",
            mr: 2,
            "&:hover": { backgroundColor: "rgba(255,255,255,0.1)" },
          }}
        >
          <ArrowBack />
        </IconButton>
        <Typography variant="h6" className="text-white font-semibold flex-1">
          {camearaData.streamname}
        </Typography>
      </div>

      {/* Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Right Panel */}
        <div className="flex flex-col flex-1 bg-black">
          <div className="flex-1 relative w-full h-full flex flex-col">
          {loader && (
            <Box 
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(0, 0, 0, 0.9)",
                zIndex: 1000,
              }}
            >
              <CircularProgress
                size={60}
                thickness={4}
                sx={{
                  color: "#00d4ff",
                  marginBottom: 3,
                }}
              />
              <Typography
                variant="h6"
                sx={{
                  color: "white",
                  fontWeight: 500,
                  textAlign: "center",
                  marginBottom: 1,
                }}
              >
                Initializing Stream...
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "rgba(255, 255, 255, 0.7)",
                  textAlign: "center",
                  maxWidth: "400px",
                }}
              >
                Connecting to camera and preparing video player
              </Typography>
            </Box>
          )}
            {/* {camearaData.id && ( */}
              <Camera360Wrapper
                playbackType={camearaData.playbackType}
                camera={camearaData}
                showControls={true}
                className="w-full h-full"
                onRotationEnd={handleNextPatrol}
                cameraType={camearaData.is_360_stream}
                is_360_stream={camearaData.is_360_stream}
                patrol={true}
                patrolPlaying={isPatrolPlaying}
                setLoader={setLoader}
              />
            {/* )} */}
            {/* Play/Pause Controls - Top Right Corner */}
            <div className="absolute top-4 right-4 z-20">
              {isPatrolPlaying ? (
                <IconButton
                  onClick={() => setIsPatrolPlaying(false)}
                  sx={{
                    color: "white",
                    backgroundColor: "rgba(0, 0, 0, 0.6)",
                    "&:hover": { backgroundColor: "rgba(0, 0, 0, 0.8)" },
                    width: 48,
                    height: 48,
                  }}
                >
                  <Pause fontSize="medium" />
                </IconButton>
              ) : (
                <IconButton
                  onClick={() => setIsPatrolPlaying(true)}
                  sx={{
                    color: "white",
                    backgroundColor: "rgba(0, 0, 0, 0.6)",
                    "&:hover": { backgroundColor: "rgba(0, 0, 0, 0.8)" },
                    width: 48,
                    height: 48,
                  }}
                >
                  <PlayArrow fontSize="medium" />
                </IconButton>
              )}
            </div>
          </div>

          {/* Patrol Controls */}
          <div className="flex items-center justify-center gap-4 p-4 bg-neutral-900 border-t border-white/10">
            {/* Previous Button */}
            <button
              onClick={handlePreviousPatrol}
              disabled={patrolIndex === 0}
              className="p-3 rounded-full text-white bg-white/10 hover:bg-white/20 disabled:text-white/30 disabled:bg-white/5 transition"
            >
              <NavigateBefore fontSize="medium" />
            </button>

            <span className="text-white min-w-[80px] text-center">
              {patrolIndex + 1} / {patrolDummyData.length}
            </span>

            {/* Next Button */}
            <button
              onClick={handleNextPatrol}
              disabled={patrolIndex >= patrolDummyData.length - 1}
              className="p-3 rounded-full text-white bg-white/10 hover:bg-white/20 disabled:text-white/30 disabled:bg-white/5 transition"
            >
              <NavigateNext fontSize="medium" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatrolView;
