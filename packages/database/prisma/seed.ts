/**
 * D.B.Agro — Database Seed Script
 *
 * Seeds: Roles, Permissions, RolePermissions, Regions, Districts,
 *         SystemSettings, GIS Layers, Super Admin user
 *
 * Usage: pnpm --filter @dbagro/database seed
 */

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting D.B.Agro database seed...\n');

  // ─── 1. Roles ───
  console.log('📋 Seeding roles...');
  const roles = await seedRoles();

  // ─── 2. Permissions ───
  console.log('🔐 Seeding permissions...');
  const permissions = await seedPermissions();

  // ─── 3. Role-Permission matrix ───
  console.log('🔗 Seeding role-permission assignments...');
  await seedRolePermissions(roles, permissions);

  // ─── 4. Regions ───
  console.log('🗺️  Seeding regions...');
  const regions = await seedRegions();

  // ─── 5. Districts ───
  console.log('🏘️  Seeding districts...');
  await seedDistricts(regions);

  // ─── 6. System Settings ───
  console.log('⚙️  Seeding system settings...');
  await seedSystemSettings();

  // ─── 7. GIS Layers ───
  console.log('🗺️  Seeding GIS layers...');
  await seedGisLayers();

  // ─── 8. Super Admin ───
  console.log('👤 Seeding super admin user...');
  await seedSuperAdmin(roles);

  console.log('\n✅ Seed completed successfully!');
}

// ══════════════════════════════════════════════
// ROLES
// ══════════════════════════════════════════════

async function seedRoles() {
  const roleData = [
    {
      name: 'SUPER_ADMIN',
      displayNameUz: 'Super Administrator',
      displayNameRu: 'Суперадминистратор',
      displayNameEn: 'Super Administrator',
      description: 'Full system access with all permissions',
      isSystem: true,
    },
    {
      name: 'REGIONAL_ADMIN',
      displayNameUz: 'Viloyat administratori',
      displayNameRu: 'Региональный администратор',
      displayNameEn: 'Regional Administrator',
      description: 'Manages all resources within assigned region',
      isSystem: true,
    },
    {
      name: 'FARM_OWNER',
      displayNameUz: 'Fermer xo\'jalik egasi',
      displayNameRu: 'Владелец фермы',
      displayNameEn: 'Farm Owner',
      description: 'Manages own farms, devices, and views recommendations',
      isSystem: true,
    },
    {
      name: 'AGRONOMIST',
      displayNameUz: 'Agronom',
      displayNameRu: 'Агроном',
      displayNameEn: 'Agronomist',
      description: 'Analyzes data, creates recommendations, monitors soil conditions',
      isSystem: true,
    },
    {
      name: 'RESEARCHER',
      displayNameUz: 'Tadqiqotchi',
      displayNameRu: 'Исследователь',
      displayNameEn: 'Researcher',
      description: 'Read-only access to anonymized datasets for research',
      isSystem: true,
    },
  ];

  const roles: Record<string, { id: string }> = {};

  for (const role of roleData) {
    const created = await prisma.role.upsert({
      where: { name: role.name },
      update: role,
      create: role,
    });
    roles[role.name] = created;
  }

  console.log(`   Created ${Object.keys(roles).length} roles`);
  return roles;
}

// ══════════════════════════════════════════════
// PERMISSIONS
// ══════════════════════════════════════════════

async function seedPermissions() {
  const resources = [
    'users',
    'roles',
    'regions',
    'districts',
    'farms',
    'fields',
    'devices',
    'sensors',
    'sensor_readings',
    'alerts',
    'recommendations',
    'recommendation_rules',
    'reports',
    'weather',
    'irrigation_plans',
    'gis_layers',
    'notifications',
    'audit_logs',
    'translations',
    'settings',
    'ai_models',
    'dashboard',
  ];

  const actions = ['create', 'read', 'update', 'delete', 'export'];
  const scopes = ['global', 'region', 'farm', 'own'];

  const permissionData: Array<{
    resource: string;
    action: string;
    scope: string;
    description: string;
  }> = [];

  for (const resource of resources) {
    for (const action of actions) {
      // Not all combinations make sense - skip some
      if (action === 'export' && ['roles', 'settings', 'translations', 'gis_layers'].includes(resource)) {
        continue;
      }

      // Global scope for all
      permissionData.push({
        resource,
        action,
        scope: 'global',
        description: `${action} ${resource} (global scope)`,
      });

      // Regional scope for regional resources
      if (['farms', 'fields', 'devices', 'sensors', 'sensor_readings', 'alerts', 'recommendations', 'reports', 'irrigation_plans'].includes(resource)) {
        permissionData.push({
          resource,
          action,
          scope: 'region',
          description: `${action} ${resource} (regional scope)`,
        });
      }

      // Farm scope for farm-related resources
      if (['fields', 'devices', 'sensors', 'sensor_readings', 'alerts', 'irrigation_plans'].includes(resource)) {
        permissionData.push({
          resource,
          action,
          scope: 'farm',
          description: `${action} ${resource} (farm scope)`,
        });
      }
    }
  }

  const permissions: Record<string, { id: string }> = {};

  for (const perm of permissionData) {
    const key = `${perm.resource}:${perm.action}:${perm.scope}`;
    const created = await prisma.permission.upsert({
      where: {
        resource_action_scope: {
          resource: perm.resource,
          action: perm.action,
          scope: perm.scope,
        },
      },
      update: perm,
      create: perm,
    });
    permissions[key] = created;
  }

  console.log(`   Created ${Object.keys(permissions).length} permissions`);
  return permissions;
}

// ══════════════════════════════════════════════
// ROLE-PERMISSION ASSIGNMENTS
// ══════════════════════════════════════════════

async function seedRolePermissions(
  roles: Record<string, { id: string }>,
  permissions: Record<string, { id: string }>,
) {
  // Clear existing assignments
  await prisma.rolePermission.deleteMany({});

  const assignments: Array<{ roleId: string; permissionId: string }> = [];

  // SUPER_ADMIN: Gets ALL permissions (global scope)
  for (const [key, perm] of Object.entries(permissions)) {
    if (key.endsWith(':global')) {
      assignments.push({
        roleId: roles['SUPER_ADMIN'].id,
        permissionId: perm.id,
      });
    }
  }

  // REGIONAL_ADMIN: Regional scope + some global reads
  const raResources = [
    'farms', 'fields', 'devices', 'sensors', 'sensor_readings',
    'alerts', 'recommendations', 'recommendation_rules',
    'reports', 'weather', 'irrigation_plans', 'notifications', 'dashboard',
  ];
  for (const [key, perm] of Object.entries(permissions)) {
    const [resource, action, scope] = key.split(':');
    if (raResources.includes(resource) && scope === 'region') {
      assignments.push({ roleId: roles['REGIONAL_ADMIN'].id, permissionId: perm.id });
    }
    // Global reads for reference data
    if (['regions', 'districts', 'gis_layers'].includes(resource) && action === 'read' && scope === 'global') {
      assignments.push({ roleId: roles['REGIONAL_ADMIN'].id, permissionId: perm.id });
    }
    // Users management at regional level
    if (resource === 'users' && ['read', 'create', 'update'].includes(action) && scope === 'region') {
      assignments.push({ roleId: roles['REGIONAL_ADMIN'].id, permissionId: perm.id });
    }
  }

  // FARM_OWNER: Farm scope for own resources
  const foResources = [
    'farms', 'fields', 'devices', 'sensors', 'sensor_readings',
    'alerts', 'irrigation_plans',
  ];
  for (const [key, perm] of Object.entries(permissions)) {
    const [resource, action, scope] = key.split(':');
    if (foResources.includes(resource) && scope === 'farm') {
      assignments.push({ roleId: roles['FARM_OWNER'].id, permissionId: perm.id });
    }
    // Read-only global for reference data
    if (['regions', 'districts', 'weather', 'gis_layers', 'recommendations', 'dashboard'].includes(resource) && action === 'read' && scope === 'global') {
      assignments.push({ roleId: roles['FARM_OWNER'].id, permissionId: perm.id });
    }
    // Reports - own farm
    if (resource === 'reports' && ['read', 'create'].includes(action) && scope === 'farm') {
      assignments.push({ roleId: roles['FARM_OWNER'].id, permissionId: perm.id });
    }
  }

  // AGRONOMIST: Read most data, CRUD recommendations
  for (const [key, perm] of Object.entries(permissions)) {
    const [resource, action, scope] = key.split(':');
    // Full access to recommendations
    if (['recommendations', 'recommendation_rules'].includes(resource) && scope === 'global') {
      assignments.push({ roleId: roles['AGRONOMIST'].id, permissionId: perm.id });
    }
    // Read access to sensor data, farms, etc at regional scope
    if (['farms', 'fields', 'devices', 'sensors', 'sensor_readings', 'alerts', 'weather', 'irrigation_plans'].includes(resource) && action === 'read' && scope === 'region') {
      assignments.push({ roleId: roles['AGRONOMIST'].id, permissionId: perm.id });
    }
    // Reports creation
    if (resource === 'reports' && ['read', 'create'].includes(action) && scope === 'global') {
      assignments.push({ roleId: roles['AGRONOMIST'].id, permissionId: perm.id });
    }
    // Reference data reads
    if (['regions', 'districts', 'gis_layers', 'dashboard'].includes(resource) && action === 'read' && scope === 'global') {
      assignments.push({ roleId: roles['AGRONOMIST'].id, permissionId: perm.id });
    }
  }

  // RESEARCHER: Read-only + export anonymized
  for (const [key, perm] of Object.entries(permissions)) {
    const [resource, action, scope] = key.split(':');
    if (['sensor_readings', 'weather', 'reports'].includes(resource) && ['read', 'export'].includes(action) && scope === 'global') {
      assignments.push({ roleId: roles['RESEARCHER'].id, permissionId: perm.id });
    }
    if (['regions', 'districts', 'farms', 'gis_layers', 'dashboard'].includes(resource) && action === 'read' && scope === 'global') {
      assignments.push({ roleId: roles['RESEARCHER'].id, permissionId: perm.id });
    }
  }

  // Deduplicate
  const unique = Array.from(
    new Map(assignments.map((a) => [`${a.roleId}:${a.permissionId}`, a])).values(),
  );

  await prisma.rolePermission.createMany({
    data: unique,
    skipDuplicates: true,
  });

  console.log(`   Created ${unique.length} role-permission assignments`);
}

// ══════════════════════════════════════════════
// REGIONS OF UZBEKISTAN
// ══════════════════════════════════════════════

async function seedRegions() {
  const regionData = [
    { code: 'TK', nameUz: 'Toshkent shahri', nameRu: 'Город Ташкент', nameEn: 'Tashkent City', areaKm2: 334.8 },
    { code: 'TO', nameUz: 'Toshkent viloyati', nameRu: 'Ташкентская область', nameEn: 'Tashkent Region', areaKm2: 15258 },
    { code: 'AN', nameUz: 'Andijon viloyati', nameRu: 'Андижанская область', nameEn: 'Andijan Region', areaKm2: 4200 },
    { code: 'BU', nameUz: 'Buxoro viloyati', nameRu: 'Бухарская область', nameEn: 'Bukhara Region', areaKm2: 39400 },
    { code: 'FA', nameUz: 'Farg\'ona viloyati', nameRu: 'Ферганская область', nameEn: 'Fergana Region', areaKm2: 6800 },
    { code: 'JI', nameUz: 'Jizzax viloyati', nameRu: 'Джизакская область', nameEn: 'Jizzakh Region', areaKm2: 20500 },
    { code: 'XO', nameUz: 'Xorazm viloyati', nameRu: 'Хорезмская область', nameEn: 'Khorezm Region', areaKm2: 6050 },
    { code: 'NA', nameUz: 'Namangan viloyati', nameRu: 'Наманганская область', nameEn: 'Namangan Region', areaKm2: 7900 },
    { code: 'NV', nameUz: 'Navoiy viloyati', nameRu: 'Навоийская область', nameEn: 'Navoi Region', areaKm2: 110800 },
    { code: 'QA', nameUz: 'Qashqadaryo viloyati', nameRu: 'Кашкадарьинская область', nameEn: 'Kashkadarya Region', areaKm2: 28400 },
    { code: 'QR', nameUz: 'Qoraqalpog\'iston Respublikasi', nameRu: 'Республика Каракалпакстан', nameEn: 'Republic of Karakalpakstan', areaKm2: 166600 },
    { code: 'SA', nameUz: 'Samarqand viloyati', nameRu: 'Самаркандская область', nameEn: 'Samarkand Region', areaKm2: 16400 },
    { code: 'SI', nameUz: 'Sirdaryo viloyati', nameRu: 'Сырдарьинская область', nameEn: 'Sirdarya Region', areaKm2: 5100 },
    { code: 'SU', nameUz: 'Surxondaryo viloyati', nameRu: 'Сурхандарьинская область', nameEn: 'Surkhandarya Region', areaKm2: 20800 },
  ];

  const regions: Record<string, { id: string }> = {};

  for (const region of regionData) {
    const created = await prisma.region.upsert({
      where: { code: region.code },
      update: region,
      create: { ...region, isActive: true },
    });
    regions[region.code] = created;
  }

  console.log(`   Created ${Object.keys(regions).length} regions`);
  return regions;
}

// ══════════════════════════════════════════════
// DISTRICTS (sample for key regions)
// ══════════════════════════════════════════════

async function seedDistricts(regions: Record<string, { id: string }>) {
  const districtData = [
    // Tashkent Region (TO)
    { regionCode: 'TO', code: 'TO-CH', nameUz: 'Chirchiq tumani', nameRu: 'Чирчикский район', nameEn: 'Chirchik District' },
    { regionCode: 'TO', code: 'TO-OL', nameUz: 'Olmaliq tumani', nameRu: 'Алмалыкский район', nameEn: 'Olmaliq District' },
    { regionCode: 'TO', code: 'TO-AN', nameUz: 'Angren tumani', nameRu: 'Ангренский район', nameEn: 'Angren District' },
    { regionCode: 'TO', code: 'TO-ZA', nameUz: 'Zangiota tumani', nameRu: 'Зангиатинский район', nameEn: 'Zangiota District' },
    { regionCode: 'TO', code: 'TO-YU', nameUz: 'Yuqorichirchiq tumani', nameRu: 'Верхнечирчикский район', nameEn: 'Upper Chirchik District' },
    { regionCode: 'TO', code: 'TO-QU', nameUz: 'Quyi Chirchiq tumani', nameRu: 'Нижнечирчикский район', nameEn: 'Lower Chirchik District' },
    { regionCode: 'TO', code: 'TO-BO', nameUz: 'Bo\'stonliq tumani', nameRu: 'Бостанлыкский район', nameEn: 'Bostanliq District' },
    { regionCode: 'TO', code: 'TO-BE', nameUz: 'Bekobod tumani', nameRu: 'Бекабадский район', nameEn: 'Bekobod District' },
    // Samarkand Region (SA)
    { regionCode: 'SA', code: 'SA-SA', nameUz: 'Samarqand tumani', nameRu: 'Самаркандский район', nameEn: 'Samarkand District' },
    { regionCode: 'SA', code: 'SA-IS', nameUz: 'Ishtixon tumani', nameRu: 'Иштыханский район', nameEn: 'Ishtikhan District' },
    { regionCode: 'SA', code: 'SA-JO', nameUz: 'Jomboy tumani', nameRu: 'Джамбайский район', nameEn: 'Jomboy District' },
    { regionCode: 'SA', code: 'SA-PA', nameUz: 'Pastdarg\'om tumani', nameRu: 'Пастдаргомский район', nameEn: 'Pastdargom District' },
    { regionCode: 'SA', code: 'SA-KA', nameUz: 'Kattaqo\'rg\'on tumani', nameRu: 'Каттакурганский район', nameEn: 'Kattakurgan District' },
    // Fergana Region (FA)
    { regionCode: 'FA', code: 'FA-FE', nameUz: 'Farg\'ona tumani', nameRu: 'Ферганский район', nameEn: 'Fergana District' },
    { regionCode: 'FA', code: 'FA-QU', nameUz: 'Quva tumani', nameRu: 'Кувинский район', nameEn: 'Kuva District' },
    { regionCode: 'FA', code: 'FA-MA', nameUz: 'Marg\'ilon tumani', nameRu: 'Маргиланский район', nameEn: 'Margilan District' },
    { regionCode: 'FA', code: 'FA-RI', nameUz: 'Rishton tumani', nameRu: 'Риштанский район', nameEn: 'Rishtan District' },
    { regionCode: 'FA', code: 'FA-QO', nameUz: 'Qo\'qon tumani', nameRu: 'Кокандский район', nameEn: 'Kokand District' },
    // Bukhara Region (BU)
    { regionCode: 'BU', code: 'BU-BU', nameUz: 'Buxoro tumani', nameRu: 'Бухарский район', nameEn: 'Bukhara District' },
    { regionCode: 'BU', code: 'BU-VA', nameUz: 'Vobkent tumani', nameRu: 'Вабкентский район', nameEn: 'Vabkent District' },
    { regionCode: 'BU', code: 'BU-GI', nameUz: 'G\'ijduvon tumani', nameRu: 'Гиждуванский район', nameEn: 'Gijduvan District' },
    { regionCode: 'BU', code: 'BU-KA', nameUz: 'Kogon tumani', nameRu: 'Каганский район', nameEn: 'Kagan District' },
    // Kashkadarya Region (QA)
    { regionCode: 'QA', code: 'QA-QA', nameUz: 'Qarshi tumani', nameRu: 'Каршинский район', nameEn: 'Karshi District' },
    { regionCode: 'QA', code: 'QA-SH', nameUz: 'Shahrisabz tumani', nameRu: 'Шахрисабзский район', nameEn: 'Shahrisabz District' },
    { regionCode: 'QA', code: 'QA-KI', nameUz: 'Kitob tumani', nameRu: 'Китабский район', nameEn: 'Kitab District' },
    // Andijan Region (AN)
    { regionCode: 'AN', code: 'AN-AN', nameUz: 'Andijon tumani', nameRu: 'Андижанский район', nameEn: 'Andijan District' },
    { regionCode: 'AN', code: 'AN-AS', nameUz: 'Asaka tumani', nameRu: 'Асакинский район', nameEn: 'Asaka District' },
    { regionCode: 'AN', code: 'AN-XO', nameUz: 'Xo\'jaobod tumani', nameRu: 'Ходжаабадский район', nameEn: 'Khojaabad District' },
    // Namangan Region (NA)
    { regionCode: 'NA', code: 'NA-NA', nameUz: 'Namangan tumani', nameRu: 'Наманганский район', nameEn: 'Namangan District' },
    { regionCode: 'NA', code: 'NA-CH', nameUz: 'Chortoq tumani', nameRu: 'Чартакский район', nameEn: 'Chartak District' },
    { regionCode: 'NA', code: 'NA-PO', nameUz: 'Pop tumani', nameRu: 'Папский район', nameEn: 'Pop District' },
    // Jizzakh Region (JI)
    { regionCode: 'JI', code: 'JI-JI', nameUz: 'Jizzax tumani', nameRu: 'Джизакский район', nameEn: 'Jizzakh District' },
    { regionCode: 'JI', code: 'JI-GA', nameUz: 'G\'allaorol tumani', nameRu: 'Галлааральский район', nameEn: 'Gallaaral District' },
    // Sirdarya Region (SI)
    { regionCode: 'SI', code: 'SI-GU', nameUz: 'Guliston tumani', nameRu: 'Гулистанский район', nameEn: 'Gulistan District' },
    { regionCode: 'SI', code: 'SI-SA', nameUz: 'Sardoba tumani', nameRu: 'Сардобинский район', nameEn: 'Sardoba District' },
    // Khorezm Region (XO)
    { regionCode: 'XO', code: 'XO-UR', nameUz: 'Urganch tumani', nameRu: 'Ургенчский район', nameEn: 'Urgench District' },
    { regionCode: 'XO', code: 'XO-XI', nameUz: 'Xiva tumani', nameRu: 'Хивинский район', nameEn: 'Khiva District' },
    // Navoi Region (NV)
    { regionCode: 'NV', code: 'NV-NV', nameUz: 'Navoiy tumani', nameRu: 'Навоийский район', nameEn: 'Navoi District' },
    { regionCode: 'NV', code: 'NV-KA', nameUz: 'Karmana tumani', nameRu: 'Карманинский район', nameEn: 'Karmana District' },
    // Surkhandarya Region (SU)
    { regionCode: 'SU', code: 'SU-TE', nameUz: 'Termiz tumani', nameRu: 'Термезский район', nameEn: 'Termez District' },
    { regionCode: 'SU', code: 'SU-DE', nameUz: 'Denov tumani', nameRu: 'Денауский район', nameEn: 'Denov District' },
    // Karakalpakstan (QR)
    { regionCode: 'QR', code: 'QR-NU', nameUz: 'Nukus tumani', nameRu: 'Нукусский район', nameEn: 'Nukus District' },
    { regionCode: 'QR', code: 'QR-XO', nameUz: 'Xo\'jayli tumani', nameRu: 'Ходжейлийский район', nameEn: 'Khojayli District' },
  ];

  let count = 0;
  for (const district of districtData) {
    const region = regions[district.regionCode];
    if (!region) continue;

    await prisma.district.upsert({
      where: { code: district.code },
      update: {
        nameUz: district.nameUz,
        nameRu: district.nameRu,
        nameEn: district.nameEn,
      },
      create: {
        regionId: region.id,
        code: district.code,
        nameUz: district.nameUz,
        nameRu: district.nameRu,
        nameEn: district.nameEn,
        isActive: true,
      },
    });
    count++;
  }

  console.log(`   Created ${count} districts`);
}


// ══════════════════════════════════════════════
// SYSTEM SETTINGS
// ══════════════════════════════════════════════

async function seedSystemSettings() {
  const settings = [
    {
      key: 'sensor.thresholds.soil_moisture',
      value: { min: 20, max: 80, unit: '%', description: 'Soil moisture alert thresholds' },
      description: 'Default soil moisture alert thresholds (%)',
      isPublic: true,
    },
    {
      key: 'sensor.thresholds.air_temperature',
      value: { min: -10, max: 45, unit: '°C', description: 'Air temperature alert thresholds' },
      description: 'Default air temperature alert thresholds (°C)',
      isPublic: true,
    },
    {
      key: 'sensor.thresholds.air_humidity',
      value: { min: 20, max: 95, unit: '%', description: 'Air humidity alert thresholds' },
      description: 'Default air humidity alert thresholds (%)',
      isPublic: true,
    },
    {
      key: 'sensor.thresholds.groundwater_level',
      value: { min: 1, max: 30, unit: 'm', description: 'Groundwater level alert thresholds' },
      description: 'Default groundwater level alert thresholds (meters)',
      isPublic: true,
    },
    {
      key: 'device.offline_timeout_minutes',
      value: { value: 30 },
      description: 'Minutes after which device is marked as offline',
      isPublic: false,
    },
    {
      key: 'device.battery_low_threshold',
      value: { value: 20 },
      description: 'Battery percentage threshold for low battery alert',
      isPublic: false,
    },
    {
      key: 'notification.default_channels',
      value: { channels: ['TELEGRAM', 'PUSH'], priorities: { CRITICAL: ['SMS', 'TELEGRAM', 'EMAIL', 'PUSH'], HIGH: ['TELEGRAM', 'PUSH'], MEDIUM: ['PUSH'], LOW: [] } },
      description: 'Default notification channels per priority level',
      isPublic: false,
    },
    {
      key: 'report.retention_days',
      value: { value: 90 },
      description: 'Number of days to retain generated reports',
      isPublic: false,
    },
    {
      key: 'weather.sync_interval_minutes',
      value: { value: 60 },
      description: 'Weather data sync interval from external API',
      isPublic: false,
    },
    {
      key: 'app.maintenance_mode',
      value: { enabled: false, message_uz: '', message_ru: '', message_en: '' },
      description: 'Application maintenance mode toggle',
      isPublic: true,
    },
    {
      key: 'app.version',
      value: { version: '1.0.0', releaseDate: '2024-01-15' },
      description: 'Current application version',
      isPublic: true,
    },
    {
      key: 'map.default_center',
      value: { lat: 41.2995, lng: 69.2401, zoom: 6 },
      description: 'Default map center (Uzbekistan center)',
      isPublic: true,
    },
    {
      key: 'map.tile_url',
      value: { url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '&copy; OpenStreetMap contributors' },
      description: 'Map tile layer URL and attribution',
      isPublic: true,
    },
    {
      key: 'ai.enabled',
      value: { enabled: false, models: [] },
      description: 'AI module activation status',
      isPublic: false,
    },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, description: setting.description, isPublic: setting.isPublic },
      create: setting,
    });
  }

  console.log(`   Created ${settings.length} system settings`);
}

// ══════════════════════════════════════════════
// GIS LAYERS
// ══════════════════════════════════════════════

async function seedGisLayers() {
  const layers = [
    {
      nameUz: 'OpenStreetMap',
      nameRu: 'OpenStreetMap',
      nameEn: 'OpenStreetMap',
      layerType: 'STATIC' as const,
      sourceType: 'TILE_URL' as const,
      sourceConfig: {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors',
        subdomains: ['a', 'b', 'c'],
      },
      isActive: true,
      isPublic: true,
      minZoom: 3,
      maxZoom: 19,
      sortOrder: 0,
    },
    {
      nameUz: 'Viloyat chegaralari',
      nameRu: 'Границы регионов',
      nameEn: 'Region Boundaries',
      layerType: 'STATIC' as const,
      sourceType: 'GEOJSON' as const,
      sourceConfig: { endpoint: '/api/v1/gis/regions' },
      styleConfig: {
        color: '#2563eb',
        weight: 2,
        fillOpacity: 0.05,
        fillColor: '#3b82f6',
      },
      isActive: true,
      isPublic: true,
      minZoom: 5,
      maxZoom: 18,
      sortOrder: 1,
    },
    {
      nameUz: 'Tuman chegaralari',
      nameRu: 'Границы районов',
      nameEn: 'District Boundaries',
      layerType: 'STATIC' as const,
      sourceType: 'GEOJSON' as const,
      sourceConfig: { endpoint: '/api/v1/gis/districts/{regionId}' },
      styleConfig: {
        color: '#7c3aed',
        weight: 1.5,
        fillOpacity: 0.03,
        fillColor: '#8b5cf6',
      },
      isActive: true,
      isPublic: true,
      minZoom: 8,
      maxZoom: 18,
      sortOrder: 2,
    },
    {
      nameUz: 'IoT qurilmalar',
      nameRu: 'IoT устройства',
      nameEn: 'IoT Devices',
      layerType: 'DYNAMIC' as const,
      sourceType: 'GEOJSON' as const,
      sourceConfig: { endpoint: '/api/v1/gis/devices' },
      styleConfig: {
        markerSize: 8,
        colors: { ACTIVE: '#22c55e', OFFLINE: '#ef4444', MAINTENANCE: '#f59e0b', PENDING: '#6b7280' },
      },
      isActive: true,
      isPublic: false,
      minZoom: 8,
      maxZoom: 18,
      updateIntervalSec: 60,
      sortOrder: 3,
    },
    {
      nameUz: 'Tuproq namligi',
      nameRu: 'Влажность почвы',
      nameEn: 'Soil Moisture',
      layerType: 'HEATMAP' as const,
      sourceType: 'COMPUTED' as const,
      sourceConfig: { endpoint: '/api/v1/gis/heatmap/soil-moisture', sensorType: 'SOIL_MOISTURE' },
      styleConfig: {
        gradient: { 0.2: '#ff0000', 0.4: '#ff8800', 0.6: '#ffff00', 0.8: '#88ff00', 1.0: '#00ff00' },
        radius: 25,
        blur: 15,
      },
      isActive: true,
      isPublic: false,
      minZoom: 7,
      maxZoom: 15,
      updateIntervalSec: 900,
      sortOrder: 4,
    },
    {
      nameUz: 'Yer osti suv sathi',
      nameRu: 'Уровень грунтовых вод',
      nameEn: 'Groundwater Level',
      layerType: 'CHOROPLETH' as const,
      sourceType: 'COMPUTED' as const,
      sourceConfig: { endpoint: '/api/v1/gis/heatmap/groundwater', sensorType: 'GROUNDWATER_LEVEL' },
      styleConfig: {
        colorScale: ['#0571b0', '#92c5de', '#f7f7f7', '#f4a582', '#ca0020'],
        breaks: [2, 5, 10, 20, 30],
      },
      isActive: true,
      isPublic: false,
      minZoom: 7,
      maxZoom: 15,
      updateIntervalSec: 3600,
      sortOrder: 5,
    },
  ];

  for (const layer of layers) {
    await prisma.gisLayer.create({ data: layer });
  }

  console.log(`   Created ${layers.length} GIS layers`);
}

// ══════════════════════════════════════════════
// SUPER ADMIN USER
// ══════════════════════════════════════════════

async function seedSuperAdmin(roles: Record<string, { id: string }>) {
  const email = process.env.SUPER_ADMIN_EMAIL || 'admin@dbagro.uz';
  const password = process.env.SUPER_ADMIN_PASSWORD || 'Admin@DBAgro2024!';
  const firstName = process.env.SUPER_ADMIN_FIRST_NAME || 'System';
  const lastName = process.env.SUPER_ADMIN_LAST_NAME || 'Administrator';

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      firstName,
      lastName,
      locale: 'uz',
      isActive: true,
      isEmailVerified: true,
    },
  });

  // Assign SUPER_ADMIN role
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: roles['SUPER_ADMIN'].id } },
    update: {},
    create: {
      userId: user.id,
      roleId: roles['SUPER_ADMIN'].id,
    },
  });

  console.log(`   Super admin created: ${email}`);
}

// ══════════════════════════════════════════════
// ENTRY POINT
// ══════════════════════════════════════════════

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
