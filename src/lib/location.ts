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

export interface ReverseGeocodeResult {
  city: string | null;
  state?: string;
  ward?: string;
  streetAddress?: string;
  formattedAddress?: string;
  source: 'google-geocoding' | 'nominatim' | 'nearest-city' | 'none';
}

/**
 * Resolves GPS latitude/longitude to the user's city (plus optional ward & street)
 * via our server-side /api/reverse-geocode endpoint, falling back to the nearest
 * known Indian city if offline or unavailable.
 */
export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const { findNearestKnownCity, normalizeCityName } = await import('../data/indianCities');

  try {
    const response = await fetch('/api/reverse-geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
    });

    if (response.ok) {
      const payload = (await response.json()) as Partial<ReverseGeocodeResult> | null;
      if (payload?.city && typeof payload.city === 'string' && payload.city.trim()) {
        return {
          city: normalizeCityName(payload.city),
          state: typeof payload.state === 'string' ? payload.state : undefined,
          ward: typeof payload.ward === 'string' ? payload.ward : undefined,
          streetAddress:
            typeof payload.streetAddress === 'string' ? payload.streetAddress : undefined,
          formattedAddress:
            typeof payload.formattedAddress === 'string' ? payload.formattedAddress : undefined,
          source: payload.source ?? 'nominatim',
        };
      }
    }
  } catch {
    // Fall through to nearest-city approximation
  }

  const nearest = findNearestKnownCity(lat, lng, 120);
  if (nearest) {
    return {
      city: nearest.name,
      state: nearest.state,
      source: 'nearest-city',
    };
  }

  return { city: null, source: 'none' };
}

export interface IndianCitySearchResult {
  name: string;
  state: string;
  lat: number;
  lng: number;
  source: 'preset' | 'live';
}

/**
 * Searches all Indian cities, towns, and villages via our backend Nominatim proxy.
 */
export async function searchIndianCities(
  query: string,
  signal?: AbortSignal
): Promise<IndianCitySearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const { normalizeCityName } = await import('../data/indianCities');

  try {
    const response = await fetch(`/api/cities/search?q=${encodeURIComponent(trimmed)}`, {
      signal,
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      cities?: Array<{ name?: string; state?: string; lat?: number; lng?: number }>;
    } | null;

    if (!payload?.cities || !Array.isArray(payload.cities)) return [];

    return payload.cities
      .filter(
        (item): item is { name: string; state: string; lat: number; lng: number } =>
          typeof item.name === 'string' &&
          item.name.trim().length >= 2 &&
          typeof item.lat === 'number' &&
          typeof item.lng === 'number'
      )
      .map((item) => ({
        name: normalizeCityName(item.name),
        state: (item.state || 'India').trim(),
        lat: item.lat,
        lng: item.lng,
        source: 'live' as const,
      }));
  } catch {
    return [];
  }
}


