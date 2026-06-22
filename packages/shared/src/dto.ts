import { Locale } from './enums';

// ── Auth DTOs ──
export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  phone?: string;
  locale?: Locale;
  regionId?: string;
  districtId?: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}

// ── User DTOs ──
export interface CreateUserDto extends RegisterDto {
  roles?: string[];
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
  locale?: Locale;
  regionId?: string;
  districtId?: string;
  telegramChatId?: string;
  isActive?: boolean;
}

// ── Farm DTOs ──
export interface CreateFarmDto {
  name: string;
  districtId: string;
  totalAreaHa?: number;
  address?: string;
  latitude?: number;
  longitude?: number;
  farmType?: string;
  waterSource?: string;
  soilType?: string;
  geojson?: object;
}

export interface UpdateFarmDto extends Partial<CreateFarmDto> {}

// ── Device DTOs ──
export interface CreateDeviceDto {
  deviceUid: string;
  farmId: string;
  fieldId?: string;
  name: string;
  description?: string;
  deviceType?: string;
  protocol?: string;
  model?: string;
  manufacturer?: string;
  latitude?: number;
  longitude?: number;
  sensors?: CreateSensorDto[];
}

export interface CreateSensorDto {
  sensorType: string;
  name: string;
  unit: string;
  minValue?: number;
  maxValue?: number;
  alertMin?: number;
  alertMax?: number;
  depthCm?: number;
}

// ── Report DTOs ──
export interface CreateReportDto {
  title: string;
  type: string;
  scopeType: string;
  scopeId?: string;
  periodStart: string;
  periodEnd: string;
  format?: string;
  parameters?: Record<string, unknown>;
}
