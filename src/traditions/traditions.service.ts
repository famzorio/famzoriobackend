import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

import {
  Prisma,
  TraditionCategory,
} from "../../generated/prisma/client";

import { CreateTraditionDto } from "./dto/create-tradition.dto";
import { UpdateTraditionDto } from "./dto/update-tradition.dto";

@Injectable()
export class TraditionsService {
  constructor(private readonly prisma: PrismaService) {}

  // Check whether the user belongs to this family
  private async checkFamilyMember(
    userId: string,
    familyId: string,
  ) {
    const membership = await this.prisma.familyMember.findUnique({
      where: {
        familyId_userId: {
          familyId,
          userId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        "You are not a member of this family.",
      );
    }

    return membership;
  }

  // Validate category
  private validateCategory(category: any) {
    if (
      !Object.values(TraditionCategory).includes(
        category as TraditionCategory,
      )
    ) {
      throw new BadRequestException(
        "Invalid tradition category.",
      );
    }
  }

  // Get families belonging to logged-in user
  async getFamilies(userId: string) {
    const memberships = await this.prisma.familyMember.findMany({
      where: {
        userId,
      },
      include: {
        family: true,
      },
      orderBy: {
        joinedAt: "desc",
      },
    });

    return memberships.map((membership) => membership.family);
  }

  // Add a new family tradition
  async create(userId: string, dto: CreateTraditionDto) {
    if (!dto.familyId) {
      throw new BadRequestException("Family ID is required.");
    }

    if (!dto.title?.trim()) {
      throw new BadRequestException("Tradition title is required.");
    }

    if (!dto.category) {
      throw new BadRequestException("Category is required.");
    }

    this.validateCategory(dto.category);

    await this.checkFamilyMember(userId, dto.familyId);

    if (dto.tags && !Array.isArray(dto.tags)) {
      throw new BadRequestException("Tags must be an array.");
    }

    return this.prisma.familyTradition.create({
      data: {
        familyId: dto.familyId,
        createdById: userId,

        category: dto.category,
        title: dto.title.trim(),

        description: dto.description ?? null,
        content: dto.content ?? null,

        origin: dto.origin ?? null,
        language: dto.language ?? null,
        occasion: dto.occasion ?? null,

        imageUrl: dto.imageUrl ?? null,
        audioUrl: dto.audioUrl ?? null,

        tags: dto.tags ?? [],
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });
  }

  // Get all traditions of a family
  async findAll(
    userId: string,
    familyId: string,
    category?: TraditionCategory,
  ) {
    await this.checkFamilyMember(userId, familyId);

    if (category) {
      this.validateCategory(category);
    }

    return this.prisma.familyTradition.findMany({
      where: {
        familyId,
        ...(category ? { category } : {}),
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  // Get one tradition
  async findOne(userId: string, id: string) {
    const tradition = await this.prisma.familyTradition.findUnique({
      where: {
        id,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    if (!tradition) {
      throw new NotFoundException("Tradition not found.");
    }

    await this.checkFamilyMember(userId, tradition.familyId);

    return tradition;
  }

  // Update a tradition
  async update(
    userId: string,
    id: string,
    dto: UpdateTraditionDto,
  ) {
    const tradition = await this.prisma.familyTradition.findUnique({
      where: {
        id,
      },
    });

    if (!tradition) {
      throw new NotFoundException("Tradition not found.");
    }

    await this.checkFamilyMember(userId, tradition.familyId);

    if (tradition.createdById !== userId) {
      throw new ForbiddenException(
        "Only the creator can edit this tradition.",
      );
    }

    if (dto.category !== undefined) {
      this.validateCategory(dto.category);
    }

    if (dto.title !== undefined && !dto.title.trim()) {
      throw new BadRequestException("Title cannot be empty.");
    }

    if (dto.tags !== undefined && !Array.isArray(dto.tags)) {
      throw new BadRequestException("Tags must be an array.");
    }

    const data: Prisma.FamilyTraditionUpdateInput = {};

    if (dto.category !== undefined) data.category = dto.category;
    if (dto.title !== undefined) data.title = dto.title.trim();

    if (dto.description !== undefined) data.description = dto.description;
    if (dto.content !== undefined) data.content = dto.content;

    if (dto.origin !== undefined) data.origin = dto.origin;
    if (dto.language !== undefined) data.language = dto.language;
    if (dto.occasion !== undefined) data.occasion = dto.occasion;

    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl;
    if (dto.audioUrl !== undefined) data.audioUrl = dto.audioUrl;

    if (dto.tags !== undefined) data.tags = dto.tags;

    return this.prisma.familyTradition.update({
      where: {
        id,
      },
      data,
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
      },
    });
  }

  // Delete a tradition
  async remove(userId: string, id: string) {
    const tradition = await this.prisma.familyTradition.findUnique({
      where: {
        id,
      },
    });

    if (!tradition) {
      throw new NotFoundException("Tradition not found.");
    }

    await this.checkFamilyMember(userId, tradition.familyId);

    if (tradition.createdById !== userId) {
      throw new ForbiddenException(
        "Only the creator can delete this tradition.",
      );
    }

    await this.prisma.familyTradition.delete({
      where: {
        id,
      },
    });

    return {
      success: true,
      message: "Tradition deleted successfully.",
    };
  }
}