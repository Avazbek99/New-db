import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as mqtt from 'mqtt';
import { DatabaseService } from '../../core/database/database.service';

@Injectable()
export class MqttService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MqttService.name);
  private client: mqtt.MqttClient;

  constructor(
    private readonly config: ConfigService,
    private readonly db: DatabaseService,
  ) {}

  async onModuleInit() {
    const host = this.config.get<string>('MQTT_HOST', 'localhost');
    const port = this.config.get<number>('MQTT_PORT', 1883);
    const username = this.config.get<string>('MQTT_USERNAME', '');
    const password = this.config.get<string>('MQTT_PASSWORD', '');

    this.client = mqtt.connect(`mqtt://${host}:${port}`, {
      username,
      password,
      clientId: `dbagro-backend-${process.pid}`,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
    });

    this.client.on('connect', () => {
      this.logger.log('Connected to MQTT broker (EMQX)');
      this.subscribeToTopics();
    });

    this.client.on('error', (error) => {
      this.logger.error(`MQTT connection error: ${error.message}`);
    });

    this.client.on('reconnect', () => {
      this.logger.warn('Reconnecting to MQTT broker...');
    });

    this.client.on('message', (topic, payload) => {
      this.handleMessage(topic, payload);
    });
  }

  async onModuleDestroy() {
    if (this.client) {
      this.client.end();
      this.logger.log('Disconnected from MQTT broker');
    }
  }

  private subscribeToTopics() {
    const topics = [
      'dbagro/devices/+/telemetry',
      'dbagro/devices/+/status',
      'dbagro/devices/+/events',
    ];

    topics.forEach((topic) => {
      this.client.subscribe(topic, { qos: 1 }, (error) => {
        if (error) {
          this.logger.error(`Failed to subscribe to ${topic}: ${error.message}`);
        } else {
          this.logger.log(`Subscribed to ${topic}`);
        }
      });
    });
  }

  private async handleMessage(topic: string, payload: Buffer) {
    try {
      const parts = topic.split('/');
      const deviceSerial = parts[2];
      const messageType = parts[3];

      const data = JSON.parse(payload.toString());

      switch (messageType) {
        case 'telemetry':
          await this.handleTelemetry(deviceSerial, data);
          break;
        case 'status':
          await this.handleStatus(deviceSerial, data);
          break;
        case 'events':
          this.logger.log(`Device event from ${deviceSerial}: ${JSON.stringify(data)}`);
          break;
        default:
          this.logger.warn(`Unknown message type: ${messageType}`);
      }
    } catch (error) {
      this.logger.error(`Error processing MQTT message on ${topic}: ${error.message}`);
    }
  }

  async handleTelemetry(deviceSerial: string, data: any) {
    const device = await this.db.device.findUnique({
      where: { serialNumber: deviceSerial },
      include: { sensors: true },
    });

    if (!device) {
      this.logger.warn(`Unknown device: ${deviceSerial}`);
      return;
    }

    // Update device last seen
    await this.db.device.update({
      where: { id: device.id },
      data: { lastSeenAt: new Date(), status: 'ACTIVE' },
    });

    // Process sensor readings from telemetry payload
    if (data.readings && Array.isArray(data.readings)) {
      for (const reading of data.readings) {
        const sensor = device.sensors.find(
          (s) => s.type === reading.type || s.externalId === reading.sensorId,
        );

        if (sensor) {
          await this.db.sensorReading.create({
            data: {
              sensorId: sensor.id,
              value: reading.value,
              rawValue: reading.rawValue,
              timestamp: reading.timestamp ? new Date(reading.timestamp) : new Date(),
              quality: reading.quality || 'GOOD',
            },
          });

          // Update sensor's last reading
          await this.db.sensor.update({
            where: { id: sensor.id },
            data: {
              lastReading: reading.value,
              lastReadingAt: new Date(),
            },
          });
        }
      }
    }
  }

  async handleStatus(deviceSerial: string, data: any) {
    const device = await this.db.device.findUnique({
      where: { serialNumber: deviceSerial },
    });

    if (!device) {
      this.logger.warn(`Unknown device for status update: ${deviceSerial}`);
      return;
    }

    await this.db.device.update({
      where: { id: device.id },
      data: {
        status: data.status || device.status,
        batteryLevel: data.batteryLevel ?? device.batteryLevel,
        signalStrength: data.signalStrength ?? device.signalStrength,
        firmwareVersion: data.firmwareVersion ?? device.firmwareVersion,
        lastSeenAt: new Date(),
      },
    });
  }

  async publishCommand(deviceSerial: string, command: any) {
    const topic = `dbagro/devices/${deviceSerial}/commands`;

    return new Promise<void>((resolve, reject) => {
      this.client.publish(
        topic,
        JSON.stringify(command),
        { qos: 1 },
        (error) => {
          if (error) {
            this.logger.error(`Failed to publish command to ${deviceSerial}: ${error.message}`);
            reject(error);
          } else {
            this.logger.log(`Command published to ${deviceSerial}`);
            resolve();
          }
        },
      );
    });
  }
}
