import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';

@Injectable()
export class GisService {
  constructor(private readonly db: DatabaseService) {}

  async getLayers() {
    return [
      { id: 'devices', name: 'Devices', type: 'point', description: 'IoT device locations' },
      { id: 'farms', name: 'Farm Boundaries', type: 'polygon', description: 'Farm field boundaries' },
      { id: 'regions', name: 'Regions', type: 'polygon', description: 'Administrative regions' },
      { id: 'districts', name: 'Districts', type: 'polygon', description: 'Administrative districts' },
      { id: 'soil-moisture', name: 'Soil Moisture', type: 'heatmap', description: 'Soil moisture levels' },
      { id: 'groundwater', name: 'Groundwater', type: 'heatmap', description: 'Groundwater levels' },
    ];
  }

  async getDeviceGeoJSON(farmId?: string, status?: string) {
    const where: any = {};

    if (farmId) {
      where.farmId = farmId;
    }

    if (status) {
      where.status = status;
    }

    // Only include devices with location data
    where.location = { not: null };

    const devices = await this.db.device.findMany({
      where,
      select: {
        id: true,
        serialNumber: true,
        name: true,
        status: true,
        location: true,
        batteryLevel: true,
        lastSeenAt: true,
        farm: { select: { id: true, name: true } },
      },
    });

    // Convert to GeoJSON FeatureCollection
    return {
      type: 'FeatureCollection',
      features: devices.map((device) => ({
        type: 'Feature',
        geometry: device.location,
        properties: {
          id: device.id,
          serialNumber: device.serialNumber,
          name: device.name,
          status: device.status,
          batteryLevel: device.batteryLevel,
          lastSeenAt: device.lastSeenAt,
          farmId: device.farm?.id,
          farmName: device.farm?.name,
        },
      })),
    };
  }

  async getFarmBoundaries(districtId?: string, regionId?: string) {
    const where: any = {
      boundary: { not: null },
      deletedAt: null,
    };

    if (districtId) {
      where.districtId = districtId;
    }

    if (regionId) {
      where.district = { regionId };
    }

    const farms = await this.db.farm.findMany({
      where,
      select: {
        id: true,
        name: true,
        boundary: true,
        totalArea: true,
        cropTypes: true,
        owner: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return {
      type: 'FeatureCollection',
      features: farms.map((farm) => ({
        type: 'Feature',
        geometry: farm.boundary,
        properties: {
          id: farm.id,
          name: farm.name,
          totalArea: farm.totalArea,
          cropTypes: farm.cropTypes,
          owner: farm.owner ? `${farm.owner.firstName} ${farm.owner.lastName}` : null,
        },
      })),
    };
  }

  async getSoilMoistureHeatmap(regionId?: string, districtId?: string) {
    const where: any = {
      type: 'SOIL_MOISTURE',
      lastReading: { not: null },
      device: { location: { not: null } },
    };

    if (districtId) {
      where.device = { ...where.device, farm: { districtId } };
    } else if (regionId) {
      where.device = { ...where.device, farm: { district: { regionId } } };
    }

    const sensors = await this.db.sensor.findMany({
      where,
      select: {
        id: true,
        lastReading: true,
        lastReadingAt: true,
        device: {
          select: { location: true },
        },
      },
    });

    return {
      type: 'FeatureCollection',
      features: sensors.map((sensor) => ({
        type: 'Feature',
        geometry: sensor.device.location,
        properties: {
          value: sensor.lastReading,
          timestamp: sensor.lastReadingAt,
          sensorId: sensor.id,
        },
      })),
    };
  }

  async getGroundwaterHeatmap(regionId?: string, districtId?: string) {
    const where: any = {
      type: 'GROUNDWATER_LEVEL',
      lastReading: { not: null },
      device: { location: { not: null } },
    };

    if (districtId) {
      where.device = { ...where.device, farm: { districtId } };
    } else if (regionId) {
      where.device = { ...where.device, farm: { district: { regionId } } };
    }

    const sensors = await this.db.sensor.findMany({
      where,
      select: {
        id: true,
        lastReading: true,
        lastReadingAt: true,
        device: {
          select: { location: true },
        },
      },
    });

    return {
      type: 'FeatureCollection',
      features: sensors.map((sensor) => ({
        type: 'Feature',
        geometry: sensor.device.location,
        properties: {
          value: sensor.lastReading,
          timestamp: sensor.lastReadingAt,
          sensorId: sensor.id,
        },
      })),
    };
  }

  async getRegionBoundaries() {
    const regions = await this.db.region.findMany({
      where: { boundary: { not: null } },
      select: {
        id: true,
        nameUz: true,
        nameRu: true,
        nameEn: true,
        code: true,
        boundary: true,
        _count: {
          select: { districts: true },
        },
      },
    });

    return {
      type: 'FeatureCollection',
      features: regions.map((region) => ({
        type: 'Feature',
        geometry: region.boundary,
        properties: {
          id: region.id,
          nameUz: region.nameUz,
          nameRu: region.nameRu,
          nameEn: region.nameEn,
          code: region.code,
          districtsCount: region._count.districts,
        },
      })),
    };
  }

  async getDistrictBoundaries(regionId: string) {
    const districts = await this.db.district.findMany({
      where: { regionId, boundary: { not: null } },
      select: {
        id: true,
        nameUz: true,
        nameRu: true,
        nameEn: true,
        code: true,
        boundary: true,
        _count: {
          select: { farms: true },
        },
      },
    });

    return {
      type: 'FeatureCollection',
      features: districts.map((district) => ({
        type: 'Feature',
        geometry: district.boundary,
        properties: {
          id: district.id,
          nameUz: district.nameUz,
          nameRu: district.nameRu,
          nameEn: district.nameEn,
          code: district.code,
          farmsCount: district._count.farms,
        },
      })),
    };
  }
}
