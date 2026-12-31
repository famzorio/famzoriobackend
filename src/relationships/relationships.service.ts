import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import {
  RelationshipType,
  VerificationStatus,
} from "../../generated/prisma/client";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class RelationshipsService {

  constructor(
    private prisma: PrismaService
  ) {}

  async create(
    userId: string,
    data: any
  ) {

    if (
      data.personAId ===
      data.personBId
    ) {
      throw new BadRequestException(
        "A person cannot be related to themselves"
      );
    }

    if (data.familyId) {

      const member =
        await this.prisma.familyMember.findFirst({

          where: {
            familyId: data.familyId,
            userId,
          },
        });

      if (!member) {
        throw new NotFoundException(
          "You are not a family member"
        );
      }
    }

    return this.prisma.relationship.create({

      data: {

        familyId:
          data.familyId,

        personAId:
          data.personAId,

        personBId:
          data.personBId,

        type:
          data.type as RelationshipType,

        source:
          data.source,

        createdById:
          userId,

        verification:
          VerificationStatus.UNVERIFIED,
      },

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
    });
  }

  async familyTree(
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
        "Family not found"
      );
    }

    return this.prisma.relationship.findMany({

      where: {
        familyId,
      },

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
    });
  }

  async verify(
    userId: string,
    relationshipId: string,
    status: VerificationStatus
  ) {

    const relationship =
      await this.prisma.relationship.findUnique({

        where: {
          id: relationshipId,
        },
      });

    if (!relationship) {
      throw new NotFoundException(
        "Relationship not found"
      );
    }

    return this.prisma.relationship.update({

      where: {
        id: relationshipId,
      },

      data: {
        verification: status,
      },
    });
  }
}