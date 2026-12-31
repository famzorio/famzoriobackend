
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { EventType } from "../../generated/prisma/client";

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  // Check whether user belongs to the family
  private async checkMembership(userId: string, familyId: string) {
    const member = await this.prisma.familyMember.findUnique({
      where: {
        familyId_userId: {
          familyId,
          userId,
        },
      },
    });

    if (!member) {
      throw new ForbiddenException(
        "You are not a member of this family.",
      );
    }

    return member;
  }

  // Get event and verify family membership
  private async getAuthorizedEvent(userId: string, eventId: string) {
    const event = await this.prisma.familyEvent.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException("Event not found.");
    }

    if (!event.familyId) {
      throw new ForbiddenException("This event is not assigned to a family.");
    }

    await this.checkMembership(userId, event.familyId);

    return event;
  }

  // CREATE EVENT
  async create(userId: string, body: any) {
    const {
      familyId,
      title,
      description,
      type,
      eventDate,
      location,
      imageUrl,
    } = body;

    if (!familyId) {
      throw new BadRequestException("Family ID is required.");
    }

    if (!title?.trim()) {
      throw new BadRequestException("Event title is required.");
    }

    if (!eventDate || Number.isNaN(new Date(eventDate).getTime())) {
      throw new BadRequestException("Valid event date is required.");
    }

    const eventType = type || "OTHER";

    if (!Object.values(EventType).includes(eventType)) {
      throw new BadRequestException("Invalid event type.");
    }

    await this.checkMembership(userId, familyId);

    return this.prisma.familyEvent.create({
      data: {
        familyId,
        createdById: userId,
        title: title.trim(),
        description: description?.trim() || null,
        type: eventType,
        eventDate: new Date(eventDate),
        location: location?.trim() || null,
        imageUrl: imageUrl || null,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: true,
          },
        },
        _count: {
          select: {
            likes: true,
            recipients: true,
          },
        },
      },
    });
  }

  // GET FAMILIES OF LOGGED-IN USER
  async getMyFamilies(userId: string) {
    return this.prisma.familyMember.findMany({
      where: { userId },
      include: {
        family: true,
      },
      orderBy: {
        joinedAt: "desc",
      },
    });
  }

  // GET ALL EVENTS FROM USER'S FAMILIES ONLY
  async getMyEvents(userId: string) {
    const memberships = await this.prisma.familyMember.findMany({
      where: { userId },
      select: { familyId: true },
    });

    const familyIds = memberships.map((item) => item.familyId);

    return this.prisma.familyEvent.findMany({
      where: {
        familyId: {
          in: familyIds,
        },
      },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: true,
          },
        },
        likes: {
          where: { userId },
          select: { id: true },
        },
        _count: {
          select: {
            likes: true,
            recipients: true,
          },
        },
      },
      orderBy: {
        eventDate: "asc",
      },
    });
  }

  // GET EVENTS FOR ONE FAMILY
  async getFamilyEvents(userId: string, familyId: string) {
    await this.checkMembership(userId, familyId);

    return this.prisma.familyEvent.findMany({
      where: { familyId },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: true,
          },
        },
        likes: {
          where: { userId },
          select: { id: true },
        },
        recipients: {
          select: {
            userId: true,
          },
        },
        _count: {
          select: {
            likes: true,
            recipients: true,
          },
        },
      },
      orderBy: {
        eventDate: "asc",
      },
    });
  }

  // GET SINGLE EVENT
  async getEvent(userId: string, eventId: string) {
    const event = await this.getAuthorizedEvent(userId, eventId);

    return this.prisma.familyEvent.findUnique({
      where: { id: event.id },
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: true,
          },
        },
        likes: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                profile: true,
              },
            },
          },
        },
        recipients: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                profile: true,
              },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            recipients: true,
          },
        },
      },
    });
  }

  // EDIT EVENT - ONLY CREATOR
  async update(userId: string, eventId: string, body: any) {
    const event = await this.getAuthorizedEvent(userId, eventId);

    if (event.createdById !== userId) {
      throw new ForbiddenException(
        "Only the event creator can edit this event.",
      );
    }

    const data: any = {};

    if (body.title !== undefined) {
      if (!body.title?.trim()) {
        throw new BadRequestException("Event title cannot be empty.");
      }
      data.title = body.title.trim();
    }

    if (body.description !== undefined) {
      data.description = body.description?.trim() || null;
    }

    if (body.location !== undefined) {
      data.location = body.location?.trim() || null;
    }

    if (body.type !== undefined) {
      if (!Object.values(EventType).includes(body.type)) {
        throw new BadRequestException("Invalid event type.");
      }
      data.type = body.type;
    }

    if (body.eventDate !== undefined) {
      const date = new Date(body.eventDate);

      if (Number.isNaN(date.getTime())) {
        throw new BadRequestException("Invalid event date.");
      }

      data.eventDate = date;
    }

    return this.prisma.familyEvent.update({
      where: { id: eventId },
      data,
      include: {
        createdBy: {
          select: {
            id: true,
            username: true,
            profile: true,
          },
        },
        _count: {
          select: {
            likes: true,
            recipients: true,
          },
        },
      },
    });
  }

  // DELETE EVENT - ONLY CREATOR
  async deleteEvent(userId: string, eventId: string) {
    const event = await this.getAuthorizedEvent(userId, eventId);

    if (event.createdById !== userId) {
      throw new ForbiddenException(
        "Only the event creator can delete this event.",
      );
    }

    return this.prisma.familyEvent.delete({
      where: { id: eventId },
    });
  }

  // SHARE EVENT WITH FAMILY MEMBERS
  async shareEvent(userId: string, eventId: string, body: any) {
    const event = await this.getAuthorizedEvent(userId, eventId);

    const familyMembers = await this.prisma.familyMember.findMany({
      where: {
        familyId: event.familyId!,
      },
      select: {
        userId: true,
      },
    });

    const requestedIds: string[] = Array.isArray(body?.userIds)
  ? Array.from(
      new Set<string>(
        body.userIds.filter(
          (id: unknown): id is string => typeof id === "string",
        ),
      ),
    )
  : familyMembers
      .map((member) => member.userId)
      .filter((id) => id !== userId);

    const validFamilyIds = new Set(
      familyMembers.map((member) => member.userId),
    );

    if (requestedIds.some((id) => !validFamilyIds.has(id))) {
      throw new BadRequestException(
        "You can only share events with members of this family.",
      );
    }

    const recipientIds = requestedIds.filter((id) => id !== userId);

    if (recipientIds.length > 0) {
      await this.prisma.familyEventRecipient.createMany({
        data: recipientIds.map((recipientId) => ({
          eventId,
          userId: recipientId,
          sharedById: userId,
        })),
        skipDuplicates: true,
      });
    }

    return {
      message: "Event shared with family members successfully.",
      eventId,
      sharedWith: recipientIds,
    };
  }

  // LIKE / UNLIKE EVENT
  async toggleLike(userId: string, eventId: string) {
    await this.getAuthorizedEvent(userId, eventId);

    const existingLike = await this.prisma.familyEventLike.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId,
        },
      },
    });

    if (existingLike) {
      await this.prisma.familyEventLike.delete({
        where: { id: existingLike.id },
      });

      return {
        liked: false,
        message: "Event unliked.",
      };
    }

    await this.prisma.familyEventLike.create({
      data: {
        eventId,
        userId,
      },
    });

    return {
      liked: true,
      message: "Event liked.",
    };
  }

  // SAVE UPLOADED IMAGE URL
  async updateImage(userId: string, eventId: string, imageUrl: string) {
    const event = await this.getAuthorizedEvent(userId, eventId);

    if (event.createdById !== userId) {
      throw new ForbiddenException(
        "Only the event creator can upload or change its image.",
      );
    }

    return this.prisma.familyEvent.update({
      where: { id: eventId },
      data: { imageUrl },
    });
  }
}
