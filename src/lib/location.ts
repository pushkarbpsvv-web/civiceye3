/**
 * Coordinate formatting, parsing, and one-shot browser Geolocation helpers.
 * Uses WGS84 decimal degrees globally without restricting or replacing user GPS fixes
 * with hardcoded sample coordinates.
 */

export interface Coordinates {
  lat: number;
  lng: number;
}

export type GeolocationFailureCode =
  | 'UNSUPPORTED'
  | 'PERMISSION_DENIED'
  | 'POSITION_UNAVAILABLE'
  | 'TIMEOUT'
  | 'UNKNOWN';

export interface GeolocationResult {
  lat: number;
  lng: number;
  accuracyMeters?: number;
}

export class GeolocationLookupError extends Error {
  readonly code: GeolocationFailureCode;

  constructor(code: GeolocationFailureCode, message: string) {
    super(message);
    this.name = 'GeolocationLookupError';
    this.code = code;
  }
}

export function isValidLatitude(lat: number): boolean {
  return Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lng: number): boolean {
  return Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

/**
 * Formats numeric latitude & longitude into a readable compass string
 * supporting all hemispheres (N/S, E/W).
 */
export function formatCoordinatesLabel(lat: number, lng: number, precision = 5): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(precision)}° ${latDir}, ${Math.abs(lng).toFixed(precision)}° ${lngDir}`;
}

/**
 * Parses either signed decimal pairs ("12.9716, 77.5946", "-33.8688 151.2093")
 * or compass-formatted pairs ("12.9716° N, 77.5946° E", "37.4220° N, 122.0841° W").
 * Returns null if input cannot be parsed into valid WGS84 coordinates.
 */
export function parseCoordinatesInput(input: string): Coordinates | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. Compass notation: e.g. "12.9718° N, 77.6412° E" or "37.4220 N 122.0841 W"
  const compassMatch =
    /^([+-]?\d+(?:\.\d+)?)\s*°?\s*([NS])\s*[,\s;]+\s*([+-]?\d+(?:\.\d+)?)\s*°?\s*([EW])$/i.exec(
      trimmed
    );
  if (compassMatch) {
    let lat = Number.parseFloat(compassMatch[1]);
    const latHem = compassMatch[2].toUpperCase();
    let lng = Number.parseFloat(compassMatch[3]);
    const lngHem = compassMatch[4].toUpperCase();

    if (latHem === 'S') lat = -Math.abs(lat);
    if (latHem === 'N') lat = Math.abs(lat);
    if (lngHem === 'W') lng = -Math.abs(lng);
    if (lngHem === 'E') lng = Math.abs(lng);

    if (isValidLatitude(lat) && isValidLongitude(lng)) {
      return { lat, lng };
    }
    return null;
  }

  // 2. Plain numeric pair: e.g. "12.9718, 77.6412" or "-33.8688, 151.2093"
  const numericMatch = /^([+-]?\d+(?:\.\d+)?)\s*[,\s;]+\s*([+-]?\d+(?:\.\d+)?)$/.exec(trimmed);
  if (numericMatch) {
    const lat = Number.parseFloat(numericMatch[1]);
    const lng = Number.parseFloat(numericMatch[2]);
    if (isValidLatitude(lat) && isValidLongitude(lng)) {
      return { lat, lng };
    }
  }

  return null;
}

/**
 * Performs a one-shot browser geolocation request when explicitly triggered by the user.
 * Never requests continuous tracking (watchPosition) and never substitutes sample coordinates.
 */
export function detectCurrentBrowserLocation(
  options: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0,
  }
): Promise<GeolocationResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(
        new GeolocationLookupError(
          'UNSUPPORTED',
          'Browser geolocation is not supported on this device. Please enter your coordinates manually.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
          reject(
            new GeolocationLookupError(
              'POSITION_UNAVAILABLE',
              'The device returned invalid GPS coordinates. Please try again or enter coordinates manually.'
            )
          );
          return;
        }

        resolve({
          lat: Number(latitude.toFixed(6)),
          lng: Number(longitude.toFixed(6)),
          accuracyMeters:
            typeof accuracy === 'number' && Number.isFinite(accuracy)
              ? Math.round(accuracy)
              : undefined,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new GeolocationLookupError(
              'PERMISSION_DENIED',
              'Location permission was denied. Allow location access in your browser settings or enter coordinates manually.'
            )
          );
          return;
        }
        if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new GeolocationLookupError(
              'POSITION_UNAVAILABLE',
              'Your current location is unavailable right now. Check device GPS/network settings or enter coordinates manually.'
            )
          );
          return;
        }
        if (err.code === err.TIMEOUT) {
          reject(
            new GeolocationLookupError(
              'TIMEOUT',
              'GPS location request timed out before acquiring a fix. Try again or enter coordinates manually.'
            )
          );
          return;
        }
        reject(
          new GeolocationLookupError(
            'UNKNOWN',
            'Unable to detect your location right now. You can enter coordinates manually.'
          )
        );
      },
      options
    );
  });
}
