import { MQTT_TOPICS } from './constants';

/**
 * Replace template variables in MQTT topic strings
 */
export function buildMqttTopic(
  template: string,
  params: Record<string, string>,
): string {
  let topic = template;
  for (const [key, value] of Object.entries(params)) {
    topic = topic.replace(`{${key}}`, value);
  }
  return topic;
}

/**
 * Build device telemetry topic
 */
export function getDeviceTelemetryTopic(deviceId: string): string {
  return buildMqttTopic(MQTT_TOPICS.DEVICE_TELEMETRY, { deviceId });
}

/**
 * Build device command topic
 */
export function getDeviceCommandTopic(deviceId: string): string {
  return buildMqttTopic(MQTT_TOPICS.DEVICE_COMMANDS, { deviceId });
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

/**
 * Generate device UID in standard format
 */
export function generateDeviceUid(
  regionCode: string,
  sequence: number,
): string {
  return `DEV-UZ-${regionCode}-${sequence.toString().padStart(4, '0')}`;
}

/**
 * Clamp a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Sleep utility for async operations
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
