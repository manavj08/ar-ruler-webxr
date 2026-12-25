// ============================================================
// useMeasurement Hook
// Connects the AR hit-test stream to the measurement engine
// and Redux store, handling point placement, live previews,
// and saving completed measurements.
// ============================================================

import { useCallback, useRef } from 'react';
import { useAppDispatch, useAppSelector } from './useTypedRedux';
import {
  startMeasurement,
  addAnchorPoint,
  updateLiveValue,
  cancelMeasurement,
  saveMeasurement,
  selectActiveMeasurement,
  selectPreferences,
} from '../store/measurementSlice';
import {
  calcDistance,
  calcHeight,
  calcAngle,
  calcPerimeter,
  calcArea,
  calcBoundingBoxVolume,
  snapToNearestAnchor,
  getAccuracyTier,
  generateId,
} from '../utils/measurementEngine';
import {
  formatDistance,
  formatArea,
  formatVolume,
  formatAngle,
} from '../utils/unitConverter';
import type {
  MeasurementMode,
  AnchorPoint,
  MeasurementResult,
  HitTestResult,
} from '../types';

export function useMeasurement() {
  const dispatch = useAppDispatch();
  const active = useAppSelector(selectActiveMeasurement);
  const prefs = useAppSelector(selectPreferences);

  // Keep a local ref to active points to avoid stale closures
  // inside the hit-test callback that runs every frame.
  const activeRef = useRef(active);
  activeRef.current = active;

  // ----------------------------------------------------------
  // Begin a new measurement in the given mode
  // ----------------------------------------------------------
  const begin = useCallback(
    (mode: MeasurementMode) => {
      dispatch(startMeasurement(mode));
    },
    [dispatch]
  );

  // ----------------------------------------------------------
  // Called every AR frame with the latest hit-test result.
  // Updates the live preview value shown in the UI.
  // ----------------------------------------------------------
  const updatePreview = useCallback(
    (hitResult: HitTestResult | null) => {
      const current = activeRef.current;
      if (!current || !hitResult) {
        dispatch(updateLiveValue(null));
        return;
      }

      // Only compute live distance once the first point is placed
      if (current.points.length === 0) return;

      const from = current.points[current.points.length - 1].position;
      const to = hitResult.position;

      switch (current.mode) {
        case 'distance':
        case 'perimeter':
          dispatch(updateLiveValue(calcDistance(from, to)));
          break;
        case 'height':
          dispatch(updateLiveValue(calcHeight(from, to)));
          break;
        default:
          dispatch(updateLiveValue(calcDistance(from, to)));
      }
    },
    [dispatch]
  );

  // ----------------------------------------------------------
  // Place an anchor point at the current hit-test position.
  // Auto-completes measurement when enough points are placed.
  // ----------------------------------------------------------
  const placePoint = useCallback(
    (hitResult: HitTestResult) => {
      const current = activeRef.current;
      if (!current) return;

      let position = hitResult.position;

      // Snap to existing anchor if within threshold
      if (prefs.snapToEdge && current.points.length > 0) {
        const snapped = snapToNearestAnchor(
          position,
          current.points,
          prefs.snapThresholdMeters
        );
        if (snapped) position = snapped.position;
      }

      const anchor: AnchorPoint = {
        id: generateId(),
        position,
        accuracyMeters: (1 - hitResult.confidence) * 0.03, // rough estimate
        accuracyTier: getAccuracyTier((1 - hitResult.confidence) * 0.03),
        timestamp: Date.now(),
      };

      dispatch(addAnchorPoint(anchor));

      // Check if we have enough points to complete this mode
      const updatedPoints = [...current.points, anchor];

      const shouldComplete = (() => {
        switch (current.mode) {
          case 'distance':
          case 'height':
            return updatedPoints.length === 2;
          case 'angle':
            return updatedPoints.length === 3;
          case 'area':
          case 'volume':
          case 'perimeter':
            // These complete when the user taps the first point again (handled
            // separately via finishPolygon), so no auto-complete here.
            return false;
          default:
            return false;
        }
      })();

      if (shouldComplete) {
        completeInternal(current.mode, updatedPoints);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dispatch, prefs]
  );

  // ----------------------------------------------------------
  // Explicitly finish a polygon measurement (area / perimeter)
  // ----------------------------------------------------------
  const finishPolygon = useCallback(() => {
    const current = activeRef.current;
    if (!current) return;
    if (current.points.length < 3) return;
    completeInternal(current.mode, current.points);
  }, []);

  // ----------------------------------------------------------
  // Internal: build and save the MeasurementResult
  // ----------------------------------------------------------
  function completeInternal(mode: MeasurementMode, points: AnchorPoint[]) {
    const positions = points.map((p) => p.position);
    let valueMeters = 0;
    let secondaryValueMeters: number | undefined;
    let angleDegrees: number | undefined;
    let displayValue = '';

    switch (mode) {
      case 'distance':
        valueMeters = calcDistance(positions[0], positions[1]);
        displayValue = formatDistance(valueMeters, prefs.unit);
        break;
      case 'height':
        valueMeters = calcHeight(positions[0], positions[1]);
        displayValue = formatDistance(valueMeters, prefs.unit);
        break;
      case 'angle':
        valueMeters = calcDistance(positions[0], positions[2]);
        angleDegrees = calcAngle(positions[0], positions[1], positions[2]);
        displayValue = formatAngle(angleDegrees);
        break;
      case 'area':
        valueMeters = calcArea(positions);
        secondaryValueMeters = calcPerimeter(positions);
        displayValue = formatArea(valueMeters, prefs.unit);
        break;
      case 'volume':
        valueMeters = calcBoundingBoxVolume(positions);
        secondaryValueMeters = calcArea(positions);
        displayValue = formatVolume(valueMeters, prefs.unit);
        break;
      case 'perimeter':
        valueMeters = calcPerimeter(positions);
        displayValue = formatDistance(valueMeters, prefs.unit);
        break;
    }

    const result: MeasurementResult = {
      id: generateId(),
      mode,
      points,
      valueMeters,
      secondaryValueMeters,
      angleDegrees,
      unit: prefs.unit,
      displayValue,
      timestamp: Date.now(),
    };

    dispatch(saveMeasurement(result));
  }

  const cancel = useCallback(() => {
    dispatch(cancelMeasurement());
  }, [dispatch]);

  return {
    active,
    begin,
    placePoint,
    updatePreview,
    finishPolygon,
    cancel,
  };
}
