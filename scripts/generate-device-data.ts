/**
 * D.B.Agro - IoT Device Data Simulator
 * Generates realistic sensor readings for development/testing
 *
 * Usage: npx tsx scripts/generate-device-data.ts
 */

import { SensorType } from '@dbagro/shared';

interface SimulatedReading {
  deviceId: string;
  timestamp: string;
  batteryLevel: number;
  signalQuality: number;
  sensors: Record<string, number>;
}

const SENSOR_RANGES: Record<string, { min: number; max: number; variance: number }> = {
  [SensorType.SOIL_MOISTURE]: { min: 15, max: 85, variance: 5 },
  [SensorType.AIR_TEMPERATURE]: { min: -5, max: 45, variance: 3 },
  [SensorType.AIR_HUMIDITY]: { min: 20, max: 95, variance: 8 },
  [SensorType.WIND_DIRECTION]: { min: 0, max: 360, variance: 45 },
  [SensorType.GROUNDWATER_LEVEL]: { min: 1, max: 15, variance: 0.5 },
};

function generateReading(deviceId: string, baseValues: Record<string, number>): SimulatedReading {
  const sensors: Record<string, number> = {};

  for (const [type, range] of Object.entries(SENSOR_RANGES)) {
    const base = baseValues[type] ?? (range.min + range.max) / 2;
    const variation = (Math.random() - 0.5) * 2 * range.variance;
    sensors[type] = Math.max(range.min, Math.min(range.max, base + variation));
    sensors[type] = Math.round(sensors[type] * 100) / 100;
  }

  return {
    deviceId,
    timestamp: new Date().toISOString(),
    batteryLevel: Math.floor(70 + Math.random() * 30),
    signalQuality: Math.floor(-90 + Math.random() * 50),
    sensors,
  };
}

// Generate 24 hours of data at 5-minute intervals
function generateDayData(deviceId: string): SimulatedReading[] {
  const readings: SimulatedReading[] = [];
  const baseValues: Record<string, number> = {
    [SensorType.SOIL_MOISTURE]: 45,
    [SensorType.AIR_TEMPERATURE]: 25,
    [SensorType.AIR_HUMIDITY]: 55,
    [SensorType.WIND_DIRECTION]: 180,
    [SensorType.GROUNDWATER_LEVEL]: 5,
  };

  const now = new Date();
  for (let i = 288; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 5 * 60 * 1000);
    const reading = generateReading(deviceId, baseValues);
    reading.timestamp = time.toISOString();

    // Update base values for realistic drift
    for (const [type, range] of Object.entries(SENSOR_RANGES)) {
      baseValues[type] = reading.sensors[type];
    }

    readings.push(reading);
  }

  return readings;
}

// Main
const testDeviceId = 'DEV-UZ-TA-0001';
const data = generateDayData(testDeviceId);
console.log(`Generated ${data.length} readings for device ${testDeviceId}`);
console.log('Sample:', JSON.stringify(data[0], null, 2));
