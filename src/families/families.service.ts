import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FamiliesService {

  constructor(
    private prisma: PrismaService
  ) {}

  async create(
    userId: string,
    name: string,
    description?: string
  ) {

    return this.prisma.family.create({

      data: {

        name,

        description,

        createdById:
          userId,

        members: {
          create: {
            userId,
          },
        },
      },

      include: {
        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },
      },
    });
  }

  async get(
    userId: string,
    familyId: string
  ) {

    await this.checkMember(
      userId,
      familyId
    );

    return this.prisma.family.findUnique({

      where: {
        id: familyId,
      },

      include: {

        members: {
          include: {
            user: {
              include: {
                profile: true,
              },
            },
          },
        },

        branches: true,

        relationships: {
          include: {

            personA: {
              include: {
                profile: true,
              },
            },

            personB: {
              include: {
                profile: true,
              },
            },
          },
        },

        events: true,

        stories: true,

        timeline: {
          orderBy: {
            eventDate: "asc",
          },
        },
      },
    });
  }

  async addMember(
    userId: string,
    familyId: string,
    memberId: string
  ) {

    await this.checkMember(
      userId,
      familyId
    );

    const exists =
      await this.prisma.familyMember.findFirst({

        where: {
          familyId,
          userId: memberId,
        },
      });

    if (exists) {
      throw new BadRequestException(
        "User already belongs to family"
      );
    }

    return this.prisma.familyMember.create({

      data: {
        familyId,
        userId: memberId,
      },

      include: {
        user: {
          include: {
            profile: true,
          },
        },
      },
    });
  }

  async createBranch(
    userId: string,
    familyId: string,
    name: string,
    description?: string
  ) {

    await this.checkMember(
      userId,
      familyId
    );

    return this.prisma.familyBranch.create({

      data: {
        familyId,
        name,
        description,
      },
    });
  }

  private async checkMember(
    userId: string,
    familyId: string
  ) {

    const member =
      await this.prisma.familyMember.findFirst({

        where: {
          familyId,
          userId,
        },
      });

    if (!member) {
      throw new NotFoundException(
        "You are not a member of this family"
      );
    }

    return member;
  }
}