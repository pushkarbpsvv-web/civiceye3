/**
 * Core TypeScript types for CivicEye.
 * Keeping all shared data models in one file makes the app easy to understand and extend.
 */

export type PageId = 'home' | 'report' | 'analysis' | 'letter' | 'map';

export type HazardCategory =
  | 'pothole'
  | 'damaged-road'
  | 'exposed-wires'
  | 'broken-streetlight'
  | 'open-manhole';

export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low';

export type HazardStatus = 'Reported' | 'Under Inspection' | 'Repair Scheduled' | 'Resolved';

export type IndianCity =
  | 'Bengaluru'
  | 'Mumbai'
  | 'Delhi NCR'
  | 'Hyderabad'
  | 'Pune'
  | 'Chennai';

export interface AIAnalysisResult {
  detectedCategory: HazardCategory;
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
  /** Real latitude & longitude for plotting pins on React-Leaflet map */
  lat: number;
  lng: number;
  imageUrl: string;
  reportedAt: string;
  reporterName: string;
  citizenNotes: string;
  analysis: AIAnalysisResult;
}

export interface ReportDraft {
  imageUrl: string;
  imageName: string;
  selectedCategory: HazardCategory | 'auto';
  city: IndianCity;
  ward: string;
  streetAddress: string;
  coordinatesLabel: string;
  citizenNotes: string;
}
