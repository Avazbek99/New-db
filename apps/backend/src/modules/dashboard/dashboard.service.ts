import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';

@Injectable()
export class DashboardService {
  constructor(private readonly db: DatabaseService) {}

  async getOverview(user: any) {
    const [
      totalRegions,
      totalFarms,
      totalDevices,
      activeDevices,
      totalSensors,
      activeAlerts,
      totalUsers,
    ] = await Promise.all([
      this.db.region.count(),
      this.db.farm.count({ where: { deletedAt: null } }),
      this.db.device.count(),
      this.db.device.count({ where: { status: 'ACTIVE' } }),
      this.db.sensor.count(),
      this.db.alert.count({ where: { status: 'ACTIVE' } }),
      this.db.user.count({ where: { deletedAt: null, isActive: true } }),
    ]);

    // Recent alerts
    const recentAlerts = await this.db.alert.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        device: { select: { id: true, name: true, farm: { select: { name: true } } } },
      },
    });

    return {
      stats: {
        regions: totalRegions,
        farms: totalFarms,
        devices: { total: totalDevices, active: activeDevices },
        sensors: totalSensors,
        activeAlerts,
        users: totalUsers,
      },
      recentAlerts,
    };
  }

  async getFarmDashboard(farmId: string) {
    const [
      farm,
      devicesCount,
      activeDevices,
      offlineDevices,
      sensorsCount,
      activeAlerts,
      recentReadings,
    ] = await Promise.all([
      this.db.farm.findUnique({
        where: { id: farmId },
        select: { id: true, name: true, totalArea: true, cropTypes: true },
      }),
      this.db.device.count({ where: { farmId } }),
      this.db.device.count({ where: { farmId, status: 'ACTIVE' } }),
      this.db.device.count({ where: { farmId, status: 'OFFLINE' } }),
      this.db.sensor.count({ where: { device: { farmId } } }),
      this.db.alert.count({ where: { device: { farmId }, status: 'ACTIVE' } }),
      this.db.sensorReading.findMany({
        where: { sensor: { device: { farmId } } },
        orderBy: { timestamp: 'desc' },
        take: 10,
        include: {
          sensor: { select: { id: true, name: true, type: true, unit: true } },
        },
      }),
    ]);

    return {
      farm,
      stats: {
        devices: { total: devicesCount, active: activeDevices, offline: offlineDevices },
        sensors: sensorsCount,
        activeAlerts,
      },
      recentReadings,
    };
  }

  async getRegionDashboard(regionId: string) {
    const [
      region,
      districtsCount,
      farmsCount,
      devicesCount,
      activeDevices,
      activeAlerts,
      usersCount,
    ] = await Promise.all([
      this.db.region.findUnique({
        where: { id: regionId },
        select: { id: true, nameUz: true, nameRu: true, nameEn: true },
      }),
      this.db.district.count({ where: { regionId } }),
      this.db.farm.count({ where: { district: { regionId }, deletedAt: null } }),
      this.db.device.count({ where: { farm: { district: { regionId } } } }),
      this.db.device.count({ where: { farm: { district: { regionId } }, status: 'ACTIVE' } }),
      this.db.alert.count({ where: { device: { farm: { district: { regionId } } }, status: 'ACTIVE' } }),
      this.db.user.count({ where: { regionId, deletedAt: null } }),
    ]);

    // District breakdown
    const districts = await this.db.district.findMany({
      where: { regionId },
      select: {
        id: true,
        nameUz: true,
        nameRu: true,
        _count: { select: { farms: true, users: true } },
      },
    });

    return {
      region,
      stats: {
        districts: districtsCount,
        farms: farmsCount,
        devices: { total: devicesCount, active: activeDevices },
        activeAlerts,
        users: usersCount,
      },
      districts,
    };
  }

  async getDeviceStatus() {
    const [active, inactive, offline, decommissioned, lowBattery] = await Promise.all([
      this.db.device.count({ where: { status: 'ACTIVE' } }),
      this.db.device.count({ where: { status: 'INACTIVE' } }),
      this.db.device.count({ where: { status: 'OFFLINE' } }),
      this.db.device.count({ where: { status: 'DECOMMISSIONED' } }),
      this.db.device.count({ where: { batteryLevel: { lt: 20 }, status: 'ACTIVE' } }),
    ]);

    // Devices not seen in last 24 hours
    const staleThreshold = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const staleDevices = await this.db.device.count({
      where: {
        status: 'ACTIVE',
        lastSeenAt: { lt: staleThreshold },
      },
    });

    return {
      byStatus: { active, inactive, offline, decommissioned },
      warnings: {
        lowBattery,
        staleDevices,
      },
      total: active + inactive + offline + decommissioned,
    };
  }
}
