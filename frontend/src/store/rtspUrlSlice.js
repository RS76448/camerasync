import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  rtspUrlSlice: {
    name: 'Video_Player',
    url: 'http://192.168.0.194:5000/api/videos/video-1761218644703-172154391.mp4',
    camera_id: 'video_001'
  }
};

const rtspUrlSlice = createSlice({
  name: 'rtspUrl',
  initialState,
  reducers: {
    updateRtspUrl: (state, action) => {
      state.rtspUrlSlice = { ...state.rtspUrlSlice, ...action.payload };
    },
  },
});

export const { updateRtspUrl } = rtspUrlSlice.actions;
export default rtspUrlSlice.reducer;
