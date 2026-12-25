// ============================================================
// Redux Store Configuration
// ============================================================

import { configureStore } from '@reduxjs/toolkit';
import measurementReducer from './measurementSlice';

export const store = configureStore({
  reducer: {
    measurement: measurementReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      // Three.js objects are not serializable — exclude them from checks
      serializableCheck: {
        ignoredPaths: ['measurement.active'],
      },
    }),
});

// TypeScript convenience types used throughout the app
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
