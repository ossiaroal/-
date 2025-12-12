
export interface Coordinates {
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
}

export interface WeatherData {
  temperature: string;
  condition: string;
  pressure: string;
  locationName: string;
  humidity: string;
  wind: string;
  traffic: string; 
  speedLimit?: number; // Added speed limit
  timestamp: number;
}

export enum AppState {
  IDLE = 'IDLE',
  DRIVING = 'DRIVING',
  ERROR = 'ERROR'
}

export interface SensorData {
  compassHeading: number;
}

export interface VehicleProfile {
  make: string;
  model: string;
  maxRangeKm: number; // Full battery range
  currentBatteryPercent: number;
  lastSyncTime: number;
  photoUrl?: string;
}

export interface TripLog {
  id: string;
  timestamp: number; // Start Time
  endTime?: number;  // End Time
  type: 'TRIP' | 'SNAPSHOT'; 
  
  // Location Data
  address: string; // Used for Snapshot location or Trip Start location
  endAddress?: string; // Trip End location
  
  latitude: number;
  longitude: number;
  altitude: number | null;
  
  // Telemetry
  temperature: string;
  condition: string;
  pressure: string;
  heading: string;
  speed: number;
  vehicleModel?: string;
  
  // Trip specifics
  distanceKm?: number;
  durationSeconds?: number;
  notes?: string; // User supplementary content
}

export interface ChargingLog {
  id: string;
  timestamp: number;
  cost: number;        
  energy: number;      
  stationName: string;
  address?: string;
  dateStr: string;     
}

export interface DiagnosticRecord {
    id: string;
    timestamp: number;
    issueDescription: string;
    aiAnalysis: string;
    severity: 'low' | 'medium' | 'high';
    photoUrl?: string;
}

export interface NavigationResult {
  destinationName: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface NavigationInstruction {
    text: string;
    distance: number; 
    type: 'turn_left' | 'turn_right' | 'straight' | 'uturn' | 'destination';
}

export type TrafficStatus = 'clear' | 'slow' | 'congested';
