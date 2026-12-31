
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

import { CreateFamilyStoryDto } from "./dto/create-family-story.dto";
import { UpdateFamilyStoryDto } from "./dto/update-family-story.dto";

import { StoryVisibility } from "../../generated/prisma/client";

@Injectable()
export class FamilyStoriesService {
  constructor(private prisma: PrismaService) {}

  // CHECK FAMILY MEMBERSHIP
  private async checkFamilyMembership(
    userId: string,
    familyId: string,
  ) {
    const family = await this.prisma.family.findUnique({
      where: { id: familyId },
      select: {
        id: true,
        createdById: true,
      },
    });

    if (!family) {
      throw new NotFoundException("Family not found.");
    }

    // Family creator is also authorized.
    if (family.createdById === userId) {
      return true;
    }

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

    return true;
  }

  // GET ALL USER FAMILY IDS
  private async getUserFamilyIds(userId: string) {
    const [memberships, createdFamilies] = await Promise.all([
      this.prisma.familyMember.findMany({
        where: { userId },
        select: { familyId: true },
      }),

      this.prisma.family.findMany({
        where: { createdById: userId },
        select: { id: true },
      }),
    ]);

    return [
      ...new Set([
        ...memberships.map((m) => m.familyId),
        ...createdFamilies.map((f) => f.id),
      ]),
    ];
  }

  // VALIDATE VISIBILITY AND FAMILY
  private async validateVisibility(
    userId: string,
    visibility: StoryVisibility,
    familyId?: string | null,
  ) {
    if (visibility === StoryVisibility.FAMILY) {
      if (!familyId) {
        throw new BadRequestException(
          "Please select a family for this story.",
        );
      }

      await this.checkFamilyMembership(userId, familyId);

      return familyId;
    }

    return null;
  }

  // CREATE STORY
  
async create(userId: string, dto: CreateFamilyStoryDto) {
  let familyId: string | null = null;

  if (dto.visibility === StoryVisibility.FAMILY) {
    const familyIds = await this.getFamilyIdsForUser(userId);

    if (familyIds.length === 0) {
      throw new BadRequestException(
        "You are not connected to any family yet.",
      );
    }

    // Associate the story with all the user's families.
    // See the multiple-family solution in Step 5 below.
    familyId = familyIds[0];
  }

  return this.prisma.familyStory.create({
    data: {
      userId,
      title: dto.title,
      content: dto.content,
      visibility: dto.visibility,
      familyId,
      mediaUrl: dto.mediaUrl,
      generation: dto.generation,
    },
    include: {
      user: {
        include: { profile: true },
      },
      family: true,
    },
  });
}


  // PUBLIC STORIES
  async getPublicStories() {
    return this.prisma.familyStory.findMany({
      where: {
        visibility: StoryVisibility.PUBLIC,
      },
      include: {
        user: {
          include: { profile: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  // PERSONAL FEED
  async getFeed(userId: string) {
    const familyIds = await this.getUserFamilyIds(userId);

    return this.prisma.familyStory.findMany({
      where: {
        OR: [
          {
            visibility: StoryVisibility.PUBLIC,
          },
          {
            userId,
          },
          {
            visibility: StoryVisibility.FAMILY,
            familyId: {
              in: familyIds,
            },
          },
        ],
      },
      include: {
        user: {
          include: { profile: true },
        },
        family: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  // MY STORIES
  async getMyStories(userId: string) {
    return this.prisma.familyStory.findMany({
      where: { userId },
      include: {
        family: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  // GET SINGLE STORY
  async getOne(id: string, userId: string) {
    const story = await this.prisma.familyStory.findUnique({
      where: { id },
      include: {
        user: {
          include: { profile: true },
        },
        family: true,
      },
    });

    if (!story) {
      throw new NotFoundException("Story not found.");
    }

    if (story.visibility === StoryVisibility.PUBLIC) {
      return story;
    }

    if (story.userId === userId) {
      return story;
    }

    if (
      story.visibility === StoryVisibility.FAMILY &&
      story.familyId
    ) {
      await this.checkFamilyMembership(userId, story.familyId);
      return story;
    }

    throw new ForbiddenException(
      "You do not have permission to view this story.",
    );
  }

  // EDIT STORY
  async update(
    id: string,
    userId: string,
    dto: UpdateFamilyStoryDto,
  ) {
    const story = await this.prisma.familyStory.findUnique({
      where: { id },
    });

    if (!story) {
      throw new NotFoundException("Story not found.");
    }

    if (story.userId !== userId) {
      throw new ForbiddenException(
        "You can only edit your own stories.",
      );
    }

    const visibility = dto.visibility ?? story.visibility;

    let familyId: string | null = null;

if (visibility === StoryVisibility.FAMILY) {
  const familyIds = await this.getFamilyIdsForUser(userId);

  if (familyIds.length === 0) {
    throw new BadRequestException(
      "You are not connected to any family yet.",
    );
  }

  familyId = familyIds[0];
}

    return this.prisma.familyStory.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.mediaUrl !== undefined && {
          mediaUrl: dto.mediaUrl,
        }),
        ...(dto.generation !== undefined && {
          generation: dto.generation,
        }),
        visibility,
        familyId,
      },
      include: {
        user: {
          include: { profile: true },
        },
        family: true,
      },
    });
  }

  // DELETE STORY
  async delete(id: string, userId: string) {
    const story = await this.prisma.familyStory.findUnique({
      where: { id },
    });

    if (!story) {
      throw new NotFoundException("Story not found.");
    }

    if (story.userId !== userId) {
      throw new ForbiddenException(
        "You can only delete your own stories.",
      );
    }

    await this.prisma.familyStory.delete({
      where: { id },
    });

    return {
      success: true,
      message: "Story deleted successfully.",
    };
  }


private async getFamilyIdsForUser(userId: string): Promise<string[]> {
  const [memberships, createdFamilies] = await Promise.all([
    this.prisma.familyMember.findMany({
      where: { userId },
      select: { familyId: true },
    }),

    this.prisma.family.findMany({
      where: { createdById: userId },
      select: { id: true },
    }),
  ]);

  return [
    ...new Set([
      ...memberships.map((member) => member.familyId),
      ...createdFamilies.map((family) => family.id),
    ]),
  ];
}


}
