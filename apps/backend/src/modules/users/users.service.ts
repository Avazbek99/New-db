import { Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(query: PaginationDto) {
    const where: any = { deletedAt: null };

    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.db.user.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          locale: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          region: { select: { id: true, nameUz: true, nameRu: true, nameEn: true } },
          roles: { include: { role: { select: { id: true, name: true, displayNameUz: true } } } },
        },
      }),
      this.db.user.count({ where }),
    ]);

    return new PaginatedResult(users, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        middleName: true,
        phone: true,
        locale: true,
        avatarUrl: true,
        regionId: true,
        districtId: true,
        telegramChatId: true,
        isActive: true,
        isEmailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        region: { select: { id: true, nameUz: true, nameRu: true, nameEn: true } },
        district: { select: { id: true, nameUz: true, nameRu: true, nameEn: true } },
        roles: { include: { role: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async create(dto: any) {
    const passwordHash = await bcrypt.hash(dto.password, 12);

    return this.db.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        middleName: dto.middleName,
        phone: dto.phone,
        locale: dto.locale || 'uz',
        regionId: dto.regionId,
        districtId: dto.districtId,
      },
    });
  }

  async update(id: string, dto: any) {
    await this.findOne(id); // Ensure exists

    return this.db.user.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
      },
    });
  }

  async softDelete(id: string) {
    await this.findOne(id);

    return this.db.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async assignRole(userId: string, roleId: string) {
    return this.db.userRole.create({
      data: { userId, roleId },
    });
  }

  async removeRole(userId: string, roleId: string) {
    return this.db.userRole.delete({
      where: { userId_roleId: { userId, roleId } },
    });
  }

  async findByEmail(email: string) {
    return this.db.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }
}
