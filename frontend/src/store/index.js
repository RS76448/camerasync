import { configureStore } from '@reduxjs/toolkit';
import rtspUrlSlice from './rtspUrlSlice';

export const store = configureStore({
  reducer: {
    rtspUrl: rtspUrlSlice,
  },
});

export default store;
