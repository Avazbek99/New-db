export const APP_NAME = 'D.B.Agro';

export const DEFAULT_LOCALE = 'uz';
export const SUPPORTED_LOCALES = ['uz', 'ru', 'en'] as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const JWT = {
  ACCESS_EXPIRATION: '15m',
  REFRESH_EXPIRATION: '7d',
} as const;

export const RATE_LIMITS = {
  AUTH: { ttl: 60, limit: 5 },
  STANDARD: { ttl: 60, limit: 100 },
  DEVICE_INGESTION: { ttl: 60, limit: 1000 },
  REPORTS: { ttl: 3600, limit: 10 },
  EXPORT: { ttl: 3600, limit: 20 },
} as const;

export const MQTT_TOPICS = {
  DEVICE_TELEMETRY: 'dbagro/devices/{deviceId}/telemetry',
  DEVICE_STATUS: 'dbagro/devices/{deviceId}/status',
  DEVICE_COMMANDS: 'dbagro/devices/{deviceId}/commands',
  DEVICE_ACK: 'dbagro/devices/{deviceId}/ack',
  REGION_ALERTS: 'dbagro/regions/{regionId}/alerts',
  SYSTEM_BROADCAST: 'dbagro/system/broadcast',
} as const;

export const WEBSOCKET_EVENTS = {
  SENSOR_READING: 'sensor:reading',
  DEVICE_STATUS: 'device:status',
  ALERT_NEW: 'alert:new',
  ALERT_RESOLVED: 'alert:resolved',
  RECOMMENDATION_NEW: 'recommendation:new',
  SUBSCRIBE_FARM: 'subscribe:farm',
  SUBSCRIBE_DEVICE: 'subscribe:device',
  SUBSCRIBE_ALERTS: 'subscribe:alerts',
  UNSUBSCRIBE: 'unsubscribe',
} as const;

export const SENSOR_DEFAULTS = {
  SOIL_MOISTURE: { unit: '%', min: 0, max: 100, alertMin: 20, alertMax: 80 },
  AIR_TEMPERATURE: { unit: '°C', min: -40, max: 60, alertMin: -10, alertMax: 45 },
  AIR_HUMIDITY: { unit: '%', min: 0, max: 100, alertMin: 20, alertMax: 95 },
  WIND_DIRECTION: { unit: '°', min: 0, max: 360 },
  WIND_SPEED: { unit: 'm/s', min: 0, max: 100, alertMax: 50 },
  GROUNDWATER_LEVEL: { unit: 'm', min: 0, max: 50, alertMin: 1, alertMax: 30 },
  SOIL_PH: { unit: 'pH', min: 0, max: 14, alertMin: 5.5, alertMax: 8.5 },
  SOIL_EC: { unit: 'mS/cm', min: 0, max: 20, alertMax: 4 },
  RAINFALL: { unit: 'mm', min: 0, max: 500 },
  SOLAR_RADIATION: { unit: 'W/m²', min: 0, max: 1500 },
  LEAF_WETNESS: { unit: '%', min: 0, max: 100 },
} as const;

export const PASSWORD_RULES = {
  MIN_LENGTH: 8,
  MAX_LENGTH: 128,
  REQUIRE_UPPERCASE: true,
  REQUIRE_LOWERCASE: true,
  REQUIRE_NUMBER: true,
  REQUIRE_SPECIAL: true,
} as const;

export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const ACCOUNT_LOCK_DURATION_MINUTES = 30;
