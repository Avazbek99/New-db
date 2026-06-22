import { Locale, UserRole, AlertPriority, AlertStatus } from './enums';

// ── API Response Types ──
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ValidationError[];
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ValidationError {
  field: string;
  message: string;
}

// ── Auth Types ──
export interface TokenPayload {
  sub: string;
  email: string;
  roles: UserRole[];
  regionId?: string;
  locale: Locale;
  iat?: number;
  exp?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: UserRole[];
  locale: Locale;
  regionId?: string;
  districtId?: string;
}

// ── Query Types ──
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
}

export interface DateRangeQuery {
  from?: string;
  to?: string;
}

// ── WebSocket Types ──
export interface SensorReadingEvent {
  deviceId: string;
  sensorId: string;
  sensorType: string;
  value: number;
  unit: string;
  time: string;
  quality: number;
}

export interface DeviceStatusEvent {
  deviceId: string;
  status: string;
  batteryLevel?: number;
  signalQuality?: number;
  time: string;
}

export interface AlertEvent {
  id: string;
  deviceId?: string;
  farmId?: string;
  priority: AlertPriority;
  status: AlertStatus;
  titleKey: string;
  messageKey: string;
  messageParams?: Record<string, unknown>;
  createdAt: string;
}

// ── IoT Payload Types ──
export interface DeviceTelemetryPayload {
  deviceId: string;
  timestamp: string;
  firmwareVersion?: string;
  batteryLevel?: number;
  signalQuality?: number;
  location?: {
    lat: number;
    lng: number;
  };
  sensors: Record<string, { value: number; unit: string }>;
}

export interface DeviceCommandPayload {
  command: string;
  parameters?: Record<string, unknown>;
  ttlSeconds?: number;
  requestId: string;
}

// ── GIS Types ──
export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface GeoBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}
