import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { CreateMemoryDto } from "./dto/create-memory.dto";

@Injectable()
export class TemporaryMemoriesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateMemoryDto) {
    const expiresAt = new Date();

    expiresAt.setDate(
      expiresAt.getDate() + dto.expiresInDays
    );

    return this.prisma.temporaryMemory.create({
      data: {
        userId,
        title: dto.title,
        content: dto.content,
        mood: dto.mood,
        expiresAt,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.temporaryMemory.findMany({
      where: {
        userId,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findOne(userId: string, id: string) {
    const memory =
      await this.prisma.temporaryMemory.findFirst({
        where: {
          id,
          userId,
          expiresAt: {
            gt: new Date(),
          },
        },
      });

    if (!memory) {
      throw new NotFoundException("Memory not found");
    }

    return memory;
  }

  async update(
    userId: string,
    id: string,
    dto: CreateMemoryDto,
  ) {
    await this.findOne(userId, id);

    const expiresAt = new Date();

    expiresAt.setDate(
      expiresAt.getDate() + dto.expiresInDays
    );

    return this.prisma.temporaryMemory.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        mood: dto.mood,
        expiresAt,
      },
    });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);

    await this.prisma.temporaryMemory.delete({
      where: { id },
    });

    return {
      success: true,
      message: "Memory deleted successfully",
    };
  }
}