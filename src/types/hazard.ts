/**
 * Core TypeScript types for CivicEye.
 * Keeping all shared data models in one file makes the app easy to understand and extend.
 */

export type PageId = 'home' | 'report' | 'analysis' | 'letter' | 'map' | 'scene3d';

export type HazardCategory =
  | 'pothole'
  | 'damaged-road'
  | 'exposed-wires'
  | 'broken-streetlight'
  | 'open-manhole'
  | 'garbage'
  | 'other';

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';

export type HazardStatus = 'Reported' | 'Under Inspection' | 'Repair Scheduled' | 'Resolved';

export type IndianCity = string;

export interface AIAnalysisResult {
  isHazardDetected?: boolean;
  detectedCategory: HazardCategory;
  hazardTitle?: string;
  severity: SeverityLevel;
  confidencePercent: number;
  summary: string;
  physicalObservations: string[];
  publicSafetyRisks: string[];
  recommendedDepartment: string;
  recommendedActionWindow: string;
}

export interface HazardReport {
  id: string;
  category: HazardCategory;
  title: string;
  severity: SeverityLevel;
  status: HazardStatus;
  city: IndianCity;
  ward: string;
  streetAddress: string;
  coordinatesLabel: string;
  /** Real latitude & longitude for plotting pins on Google Maps */
  lat: number;
  lng: number;
  imageUrl: string;
  reportedAt: string;
  reporterName: string;
  reporterUid?: string;
  isPublic?: boolean;
  citizenNotes: string;
  analysis: AIAnalysisResult;
}

export type CoordinateSource = 'unset' | 'gps' | 'manual';
export type CitySource = 'preset' | 'manual' | 'gps';

export interface ReportDraft {
  imageUrl: string;
  imageName: string;
  selectedCategory: HazardCategory | 'auto';
  city: IndianCity;
  citySource?: CitySource;
  cityLat?: number;
  cityLng?: number;
  ward: string;
  streetAddress: string;
  coordinatesLabel: string;
  lat?: number;
  lng?: number;
  coordinateSource?: CoordinateSource;
  gpsAccuracyMeters?: number;
  citizenNotes: string;
}

export interface SearchGroundingSource {
  title: string;
  uri: string;
}

export interface SearchGroundingResponse {
  summaryMarkdown: string;
  sources: SearchGroundingSource[];
  isFallback?: boolean;
  notice?: string;
}

export interface MapsGroundingPlaceLink {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

export interface MapsGroundingResponse {
  summaryMarkdown: string;
  places: MapsGroundingPlaceLink[];
  isFallback?: boolean;
  notice?: string;
}
