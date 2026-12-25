// ============================================================
// Redux Toolkit Slice — Measurement State
// ============================================================

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type {
  MeasurementState,
  MeasurementResult,
  ActiveMeasurement,
  AnchorPoint,
  MeasurementMode,
  UserPreferences,
} from '../types';

// ----------------------------------------------------------
// Initial state
// ----------------------------------------------------------
const initialPreferences: UserPreferences = {
  unit: 'cm',
  snapToEdge: true,
  showGrid: true,
  showAccuracyColors: true,
  snapThresholdMeters: 0.02, // 2 cm snap radius
};

const initialState: MeasurementState = {
  active: null,
  history: [],
  preferences: initialPreferences,
  isARSessionActive: false,
  isHitTestSupported: false,
  error: null,
};

// ----------------------------------------------------------
// Slice
// ----------------------------------------------------------
const measurementSlice = createSlice({
  name: 'measurement',
  initialState,
  reducers: {
    // ── AR Session ─────────────────────────────────────────
    setARSessionActive(state, action: PayloadAction<boolean>) {
      state.isARSessionActive = action.payload;
      if (!action.payload) {
        // Clean up active measurement when session ends
        state.active = null;
      }
    },

    setHitTestSupported(state, action: PayloadAction<boolean>) {
      state.isHitTestSupported = action.payload;
    },

    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },

    // ── Active Measurement ─────────────────────────────────
    startMeasurement(state, action: PayloadAction<MeasurementMode>) {
      state.active = {
        mode: action.payload,
        points: [],
        liveValueMeters: null,
      };
    },

    addAnchorPoint(state, action: PayloadAction<AnchorPoint>) {
      if (!state.active) return;
      state.active.points.push(action.payload);
    },

    updateLiveValue(state, action: PayloadAction<number | null>) {
      if (!state.active) return;
      state.active.liveValueMeters = action.payload;
    },

    cancelMeasurement(state) {
      state.active = null;
    },

    // ── Completed Measurements ─────────────────────────────
    saveMeasurement(state, action: PayloadAction<MeasurementResult>) {
      state.history.unshift(action.payload); // newest first
      state.active = null;
    },

    deleteMeasurement(state, action: PayloadAction<string>) {
      state.history = state.history.filter((m) => m.id !== action.payload);
    },

    updateMeasurementLabel(
      state,
      action: PayloadAction<{ id: string; label: string }>
    ) {
      const measurement = state.history.find((m) => m.id === action.payload.id);
      if (measurement) {
        measurement.label = action.payload.label;
      }
    },

    clearHistory(state) {
      state.history = [];
    },

    // ── User Preferences ───────────────────────────────────
    setUnit(state, action: PayloadAction<UserPreferences['unit']>) {
      state.preferences.unit = action.payload;
    },

    setSnapToEdge(state, action: PayloadAction<boolean>) {
      state.preferences.snapToEdge = action.payload;
    },

    setShowGrid(state, action: PayloadAction<boolean>) {
      state.preferences.showGrid = action.payload;
    },

    setShowAccuracyColors(state, action: PayloadAction<boolean>) {
      state.preferences.showAccuracyColors = action.payload;
    },

    updatePreferences(state, action: PayloadAction<Partial<UserPreferences>>) {
      state.preferences = { ...state.preferences, ...action.payload };
    },
  },
});

export const {
  setARSessionActive,
  setHitTestSupported,
  setError,
  startMeasurement,
  addAnchorPoint,
  updateLiveValue,
  cancelMeasurement,
  saveMeasurement,
  deleteMeasurement,
  updateMeasurementLabel,
  clearHistory,
  setUnit,
  setSnapToEdge,
  setShowGrid,
  setShowAccuracyColors,
  updatePreferences,
} = measurementSlice.actions;

export default measurementSlice.reducer;

// ----------------------------------------------------------
// Selectors
// ----------------------------------------------------------
import type { RootState } from './index';

export const selectActiveMeasurement = (state: RootState) =>
  state.measurement.active;
export const selectHistory = (state: RootState) => state.measurement.history;
export const selectPreferences = (state: RootState) =>
  state.measurement.preferences;
export const selectIsARActive = (state: RootState) =>
  state.measurement.isARSessionActive;
export const selectHitTestSupported = (state: RootState) =>
  state.measurement.isHitTestSupported;
export const selectError = (state: RootState) => state.measurement.error;
