export enum Locale {
  UZ = 'uz',
  RU = 'ru',
  EN = 'en',
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  REGIONAL_ADMIN = 'REGIONAL_ADMIN',
  FARM_OWNER = 'FARM_OWNER',
  AGRONOMIST = 'AGRONOMIST',
  RESEARCHER = 'RESEARCHER',
}

export enum DeviceStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  OFFLINE = 'OFFLINE',
  MAINTENANCE = 'MAINTENANCE',
  DECOMMISSIONED = 'DECOMMISSIONED',
}

export enum DeviceProtocol {
  MQTT = 'MQTT',
  HTTP = 'HTTP',
  LORAWAN = 'LORAWAN',
  GSM = 'GSM',
  WIFI = 'WIFI',
}

export enum DeviceType {
  STATION = 'STATION',
  PROBE = 'PROBE',
  GATEWAY = 'GATEWAY',
}

export enum SensorType {
  SOIL_MOISTURE = 'SOIL_MOISTURE',
  AIR_TEMPERATURE = 'AIR_TEMPERATURE',
  AIR_HUMIDITY = 'AIR_HUMIDITY',
  WIND_DIRECTION = 'WIND_DIRECTION',
  WIND_SPEED = 'WIND_SPEED',
  GROUNDWATER_LEVEL = 'GROUNDWATER_LEVEL',
  SOIL_PH = 'SOIL_PH',
  SOIL_EC = 'SOIL_EC',
  RAINFALL = 'RAINFALL',
  SOLAR_RADIATION = 'SOLAR_RADIATION',
  LEAF_WETNESS = 'LEAF_WETNESS',
}

export enum AlertPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}

export enum AlertTrigger {
  THRESHOLD = 'THRESHOLD',
  OFFLINE = 'OFFLINE',
  BATTERY = 'BATTERY',
  RULE = 'RULE',
  MANUAL = 'MANUAL',
}

export enum NotificationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  TELEGRAM = 'TELEGRAM',
  PUSH = 'PUSH',
}

export enum RecommendationType {
  IRRIGATION = 'IRRIGATION',
  FERTILIZATION = 'FERTILIZATION',
  PEST_CONTROL = 'PEST_CONTROL',
  HARVEST = 'HARVEST',
  WARNING = 'WARNING',
  INFO = 'INFO',
}

export enum ReportType {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  REGIONAL = 'REGIONAL',
  NATIONAL = 'NATIONAL',
  CUSTOM = 'CUSTOM',
}

export enum ReportFormat {
  PDF = 'PDF',
  EXCEL = 'EXCEL',
  CSV = 'CSV',
}

export enum ReportScopeType {
  FARM = 'FARM',
  DISTRICT = 'DISTRICT',
  REGION = 'REGION',
  NATIONAL = 'NATIONAL',
}
