// ============================================================
// Unit Converter Utility
// All internal measurements are stored in METRES.
// These helpers convert to/from display units.
// ============================================================

import type { MeasurementUnit } from '../types';

// ----------------------------------------------------------
// Conversion factors  (1 metre = N <unit>)
// ----------------------------------------------------------
const METERS_TO: Record<MeasurementUnit, number> = {
  mm: 1000,
  cm: 100,
  m: 1,
  in: 39.3701,
  ft: 3.28084,
};

/** Convert a value in metres to the requested unit */
export function metersToUnit(meters: number, unit: MeasurementUnit): number {
  return meters * METERS_TO[unit];
}

/** Convert a value in a given unit back to metres */
export function unitToMeters(value: number, unit: MeasurementUnit): number {
  return value / METERS_TO[unit];
}

// ----------------------------------------------------------
// Formatting helpers
// ----------------------------------------------------------

/** Return a human-readable label for a unit */
export function unitLabel(unit: MeasurementUnit): string {
  const labels: Record<MeasurementUnit, string> = {
    mm: 'mm',
    cm: 'cm',
    m: 'm',
    in: 'in',
    ft: 'ft',
  };
  return labels[unit];
}

/** Format a distance (metres) as a display string */
export function formatDistance(meters: number, unit: MeasurementUnit): string {
  const value = metersToUnit(meters, unit);
  const decimals = unit === 'mm' ? 0 : unit === 'cm' ? 1 : 2;
  return `${value.toFixed(decimals)} ${unitLabel(unit)}`;
}

/** Format an area (square metres) as a display string */
export function formatArea(squareMeters: number, unit: MeasurementUnit): string {
  // Area conversion: multiply square factor
  const factor = METERS_TO[unit];
  const value = squareMeters * factor * factor;
  const decimals = unit === 'mm' ? 0 : 2;
  const unitStr = unit === 'ft' ? 'ft²' : unit === 'in' ? 'in²' : `${unitLabel(unit)}²`;
  return `${value.toFixed(decimals)} ${unitStr}`;
}

/** Format a volume (cubic metres) as a display string */
export function formatVolume(cubicMeters: number, unit: MeasurementUnit): string {
  const factor = METERS_TO[unit];
  const value = cubicMeters * factor * factor * factor;
  const decimals = unit === 'mm' ? 0 : 2;
  const unitStr = unit === 'ft' ? 'ft³' : unit === 'in' ? 'in³' : `${unitLabel(unit)}³`;
  return `${value.toFixed(decimals)} ${unitStr}`;
}

/** Format an angle in degrees */
export function formatAngle(degrees: number): string {
  return `${degrees.toFixed(1)}°`;
}

/** All available units for the unit picker */
export const ALL_UNITS: MeasurementUnit[] = ['mm', 'cm', 'm', 'in', 'ft'];
