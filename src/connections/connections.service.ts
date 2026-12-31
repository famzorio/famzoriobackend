import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

import {
  RelationshipType,
  NotificationType,
} from "../../generated/prisma/client";

@Injectable()
export class ConnectionsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ==========================================
  // 1. SEND CONNECTION REQUEST
  // ==========================================

  async send(
    senderId: string,
    receiverId?: string,
    relationshipId?: string,
    inviteEmail?: string,
    invitePhone?: string,
    inviteUsername?: string,
    relationshipType?: string,
    message?: string,
  ) {
    // ------------------------------------------
    // Validate sender
    // ------------------------------------------

    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
    });

    if (!sender) {
      throw new NotFoundException("Sender not found");
    }

    // ------------------------------------------
    // Validate relationship type
    // ------------------------------------------

    let validRelationshipType: RelationshipType =
      RelationshipType.OTHER;

    if (relationshipType) {
      if (
        !Object.values(RelationshipType).includes(
          relationshipType as RelationshipType,
        )
      ) {
        throw new BadRequestException(
          "Invalid relationship type",
        );
      }

      validRelationshipType =
        relationshipType as RelationshipType;
    }

    // ------------------------------------------
    // Registered user connection
    // ------------------------------------------

    if (receiverId) {
      if (senderId === receiverId) {
        throw new BadRequestException(
          "You cannot connect with yourself",
        );
      }

      const receiver =
        await this.prisma.user.findUnique({
          where: { id: receiverId },
        });

      if (!receiver) {
        throw new NotFoundException(
          "Receiver not found",
        );
      }

      // Check existing pending or accepted request
      const existingRequest =
        await this.prisma.connectionRequest.findFirst({
          where: {
            OR: [
              {
                senderId,
                receiverId,
                status: {
                  in: ["PENDING", "ACCEPTED"],
                },
              },
              {
                senderId: receiverId,
                receiverId: senderId,
                status: {
                  in: ["PENDING", "ACCEPTED"],
                },
              },
            ],
          },
        });

      if (existingRequest) {
        throw new BadRequestException(
          "A connection request already exists",
        );
      }

      // ------------------------------------------
      // Create or validate relationship
      // ------------------------------------------

      let finalRelationshipId = relationshipId;

      if (relationshipId) {
        const existingRelationship =
          await this.prisma.relationship.findUnique({
            where: {
              id: relationshipId,
            },
          });

        if (!existingRelationship) {
          throw new NotFoundException(
            "Relationship not found",
          );
        }

        const validUsers =
          (existingRelationship.personAId === senderId &&
            existingRelationship.personBId === receiverId) ||
          (existingRelationship.personAId === receiverId &&
            existingRelationship.personBId === senderId);

        if (!validUsers) {
          throw new BadRequestException(
            "This relationship does not belong to these users",
          );
        }
      } else {
        const relationship =
          await this.prisma.relationship.create({
            data: {
              personAId: senderId,
              personBId: receiverId,
              type: validRelationshipType,
              createdById: senderId,
            },
          });

        finalRelationshipId = relationship.id;
      }

      // ------------------------------------------
      // Create connection request
      // ------------------------------------------

      const result =
        await this.prisma.connectionRequest.create({
          data: {
            senderId,
            receiverId,
            relationshipId: finalRelationshipId,
            status: "PENDING",
          },
          include: {
            relationship: true,
            sender: {
              include: {
                profile: true,
              },
            },
            receiver: {
              include: {
                profile: true,
              },
            },
          },
        });

      // ------------------------------------------
      // Create notification
      // ------------------------------------------

      await this.prisma.notification.create({
        data: {
          userId: receiverId,
          type: NotificationType.CONNECTION_REQUEST,
          title: "New connection request",
          message:
            "Someone sent you a family connection request.",
          relatedId: result.id,
        },
      });

      return {
        success: true,
        message: "Connection request sent successfully",
        connection: result,
      };
    }

    // ------------------------------------------
    // External user invitation
    // ------------------------------------------

    if (
      !inviteEmail &&
      !invitePhone &&
      !inviteUsername
    ) {
      throw new BadRequestException(
        "Provide a receiver ID, email, phone number, or username",
      );
    }

    const invitation =
      await this.prisma.connectionInvite.create({
        data: {
          senderId,
          email: inviteEmail || null,
          phone: invitePhone || null,
          username: inviteUsername || null,
          relationshipType: validRelationshipType,
          message: message || null,
          status: "PENDING",
        },
      });

    return {
      success: true,
      message: "Connection invitation created successfully",
      invitation,
    };
  }

  // ==========================================
  // 2. RECEIVED CONNECTION REQUESTS
  // ==========================================

  async received(userId: string) {
    const requests =
      await this.prisma.connectionRequest.findMany({
        where: {
          receiverId: userId,
          status: "PENDING",
        },
        include: {
          relationship: true,
          sender: {
            include: {
              profile: true,
            },
          },
          receiver: {
            include: {
              profile: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

    return {
      success: true,
      count: requests.length,
      requests,
    };
  }

  // ==========================================
  // 3. SENT CONNECTION REQUESTS
  // ==========================================

  async sent(userId: string) {
    const requests =
      await this.prisma.connectionRequest.findMany({
        where: {
          senderId: userId,
        },
        include: {
          relationship: true,
          sender: {
            include: {
              profile: true,
            },
          },
          receiver: {
            include: {
              profile: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

    return {
      success: true,
      count: requests.length,
      requests,
    };
  }

  // ==========================================
  // 4. ACCEPTED CONNECTIONS
  // ==========================================

  async accepted(userId: string) {
    const requests =
      await this.prisma.connectionRequest.findMany({
        where: {
          status: "ACCEPTED",
          OR: [
            {
              senderId: userId,
            },
            {
              receiverId: userId,
            },
          ],
        },
        include: {
          relationship: true,
          sender: {
            include: {
              profile: true,
            },
          },
          receiver: {
            include: {
              profile: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

    return {
      success: true,
      count: requests.length,
      connections: requests,
    };
  }

  // ==========================================
  // 5. ACCEPT / REJECT CONNECTION REQUEST
  // ==========================================

  
  async respond(
    userId: string,
    connectionId: string,
    status: "ACCEPTED" | "REJECTED",
  ) {
    const request = await this.prisma.connectionRequest.findUnique({
      where: { id: connectionId },
      include: {
        sender: true,
        receiver: true,
        relationship: true,
      },
    });

    if (!request) {
      throw new NotFoundException("Connection request not found");
    }

    if (request.receiverId !== userId) {
      throw new ForbiddenException(
        "You cannot respond to this request",
      );
    }

    if (request.status !== "PENDING") {
      throw new BadRequestException(
        "This connection request has already been processed",
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // Prevent two simultaneous responses to the same request.
      const updatedCount = await tx.connectionRequest.updateMany({
        where: {
          id: connectionId,
          status: "PENDING",
        },
        data: { status },
      });

      if (updatedCount.count !== 1) {
        throw new BadRequestException(
          "This connection request has already been processed",
        );
      }

      let familyId: string | null = null;

      // Only create/reuse a family when the request is accepted.
      if (status === "ACCEPTED") {
        // Find families already shared by both users.
        const senderMemberships = await tx.familyMember.findMany({
          where: { userId: request.senderId },
          select: { familyId: true },
          orderBy: { joinedAt: "asc" },
        });

        const senderFamilyIds = senderMemberships.map(
          (membership) => membership.familyId,
        );

        if (senderFamilyIds.length > 0) {
          const sharedMembership = await tx.familyMember.findFirst({
            where: {
              userId: request.receiverId,
              familyId: { in: senderFamilyIds },
            },
            select: { familyId: true },
          });

          familyId = sharedMembership?.familyId ?? null;
        }

        // If they do not already share a family,
        // reuse one existing family if possible.
        if (!familyId && senderFamilyIds.length > 0) {
          familyId = senderFamilyIds[0];
        }

        if (!familyId) {
          const receiverMembership = await tx.familyMember.findFirst({
            where: { userId: request.receiverId },
            orderBy: { joinedAt: "asc" },
            select: { familyId: true },
          });

          familyId = receiverMembership?.familyId ?? null;
        }

        // Neither user has an existing family.
        // Create a new family.
        if (!familyId) {
          const family = await tx.family.create({
            data: {
              name: `${request.sender.username} & ${request.receiver.username} Family`,
              createdById: request.senderId,
            },
          });

          familyId = family.id;
        }

        // Ensure BOTH users belong to the shared family.
        await tx.familyMember.createMany({
          data: [
            {
              familyId,
              userId: request.senderId,
            },
            {
              familyId,
              userId: request.receiverId,
            },
          ],
          skipDuplicates: true,
        });

        // Attach the relationship to the shared family.
        if (request.relationshipId) {
          await tx.relationship.update({
            where: { id: request.relationshipId },
            data: { familyId },
          });
        }
      }

      const updatedRequest = await tx.connectionRequest.findUnique({
        where: { id: connectionId },
        include: {
          relationship: true,
          sender: {
            include: { profile: true },
          },
          receiver: {
            include: { profile: true },
          },
        },
      });

      await tx.notification.create({
        data: {
          userId: request.senderId,
          type:
            status === "ACCEPTED"
              ? NotificationType.CONNECTION_ACCEPTED
              : NotificationType.CONNECTION_REJECTED,
          title:
            status === "ACCEPTED"
              ? "Connection request accepted"
              : "Connection request rejected",
          message:
            status === "ACCEPTED"
              ? "Your family connection request was accepted."
              : "Your family connection request was rejected.",
          relatedId: connectionId,
        },
      });

      return {
        connection: updatedRequest,
        familyId,
      };
    });

    return {
      success: true,
      message:
        status === "ACCEPTED"
          ? "Connection accepted and family membership created successfully"
          : "Connection request rejected successfully",
      connection: result.connection,
      familyId: result.familyId,
    };
  }

    // ==========================================
  // 6. FIND MY RELATION
  // ==========================================

  async searchRelatives(
    userId: string,
    filters: {
      firstName?: string;
      lastName?: string;
      famzoraId?: string;
      grandfatherName?: string;
      grandmotherName?: string;
      fatherName?: string;
      motherName?: string;
      familyName?: string;
      nativePlace?: string;
      birthplace?: string;
      currentLocation?: string;
      profession?: string;
      industry?: string;
      mobileNumber?: string;
    },
  ) {
    const searchConditions: any[] = [];

    const contains = (value: string) => ({
      contains: value.trim(),
      mode: "insensitive" as const,
    });

    // Only show profiles that allow discovery
    // and are not marked PRIVATE.
    const visibleProfile = {
      OR: [
        {
          privacy: {
            is: null,
          },
        },
        {
          privacy: {
            is: {
              discoveryEnabled: true,
              profileVisibility: {
                not: "PRIVATE",
              },
            },
          },
        },
      ],
    };

    const addProfileSearch = (
      field: string,
      value?: string,
    ) => {
      if (!value?.trim()) return;

      searchConditions.push({
        AND: [
          {
            profile: {
              is: {
                [field]: contains(value),
              },
            },
          },
          visibleProfile,
        ],
      });
    };

    // Basic profile fields
    addProfileSearch("firstName", filters.firstName);
    addProfileSearch("lastName", filters.lastName);
    addProfileSearch("fatherName", filters.fatherName);
    addProfileSearch("motherName", filters.motherName);
    addProfileSearch("nativePlace", filters.nativePlace);
    addProfileSearch("birthplace", filters.birthplace);
    addProfileSearch("profession", filters.profession);
    addProfileSearch("industry", filters.industry);

    // Current location is stored in Profile.location.
    if (filters.currentLocation?.trim()) {
      searchConditions.push({
        AND: [
          {
            profile: {
              is: {
                OR: [
                  {
                    location: contains(filters.currentLocation),
                  },
                  {
                    city: contains(filters.currentLocation),
                  },
                  {
                    village: contains(filters.currentLocation),
                  },
                ],
              },
            },
          },
          visibleProfile,
        ],
      });
    }

    // Famzora ID:
    // Your current schema has User.id and User.username,
    // but does not have a separate famzoraId column.
    if (filters.famzoraId?.trim()) {
      searchConditions.push({
        OR: [
          {
            id: {
              contains: filters.famzoraId.trim(),
              mode: "insensitive",
            },
          },
          {
            username: contains(filters.famzoraId),
          },
        ],
      });
    }

    // Family name is stored in Family.name.
    if (filters.familyName?.trim()) {
      searchConditions.push({
        AND: [
          {
            familyMembers: {
              some: {
                family: {
                  is: {
                    name: contains(filters.familyName),
                  },
                },
              },
            },
          },
          visibleProfile,
        ],
      });
    }

    // Grandparent-name searches require user permission.
    if (filters.grandfatherName?.trim()) {
      searchConditions.push({
        AND: [
          {
            profile: {
              is: {
                grandfatherName: contains(
                  filters.grandfatherName,
                ),
              },
            },
          },
          {
            privacy: {
              is: {
                discoveryEnabled: true,
                grandparentSearchEnabled: true,
                profileVisibility: {
                  not: "PRIVATE",
                },
              },
            },
          },
        ],
      });
    }

    if (filters.grandmotherName?.trim()) {
      searchConditions.push({
        AND: [
          {
            profile: {
              is: {
                grandmotherName: contains(
                  filters.grandmotherName,
                ),
              },
            },
          },
          {
            privacy: {
              is: {
                discoveryEnabled: true,
                grandparentSearchEnabled: true,
                profileVisibility: {
                  not: "PRIVATE",
                },
              },
            },
          },
        ],
      });
    }

    // Mobile-number search is disabled unless the user
    // explicitly enables mobileSearchEnabled.
    if (filters.mobileNumber?.trim()) {
      searchConditions.push({
        AND: [
          {
            profile: {
              is: {
                phone: contains(filters.mobileNumber),
              },
            },
          },
          {
            privacy: {
              is: {
                discoveryEnabled: true,
                mobileSearchEnabled: true,
                profileVisibility: {
                  not: "PRIVATE",
                },
              },
            },
          },
        ],
      });
    }

    if (searchConditions.length === 0) {
      throw new BadRequestException(
        "Please provide at least one search field",
      );
    }

    const users = await this.prisma.user.findMany({
      where: {
        id: {
          not: userId,
        },
        OR: searchConditions,
      },
      select: {
        id: true,
        username: true,

        profile: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            gender: true,
            dateOfBirth: true,
            profession: true,
            education: true,
            location: true,
            village: true,
            city: true,
            state: true,
            country: true,
            nativePlace: true,
            birthplace: true,
            fatherName: true,
            motherName: true,
            grandfatherName: true,
            grandmotherName: true,
            industry: true,
            avatar: true,
            phone: true,
          },
        },

        privacy: {
          select: {
            mobileSearchEnabled: true,
          },
        },

        familyMembers: {
          select: {
            family: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      take: 50,
      orderBy: {
        createdAt: "desc",
      },
    });

    const results = users.map((user) => ({
      userId: user.id,
      famzoraId: user.id,
      username: user.username,

      firstName: user.profile?.firstName ?? "",
      lastName: user.profile?.lastName ?? "",
      displayName: user.profile?.displayName ?? "",

      gender: user.profile?.gender ?? null,
      dateOfBirth: user.profile?.dateOfBirth ?? null,

      profession: user.profile?.profession ?? "",
      education: user.profile?.education ?? "",
      industry: user.profile?.industry ?? "",

      location: user.profile?.location ?? "",
      currentLocation: user.profile?.location ?? "",
      village: user.profile?.village ?? "",
      city: user.profile?.city ?? "",
      state: user.profile?.state ?? "",
      country: user.profile?.country ?? "",

      nativePlace: user.profile?.nativePlace ?? "",
      birthplace: user.profile?.birthplace ?? "",

      fatherName: user.profile?.fatherName ?? "",
      motherName: user.profile?.motherName ?? "",
      grandfatherName: user.profile?.grandfatherName ?? "",
      grandmotherName: user.profile?.grandmotherName ?? "",

      familyNames: user.familyMembers.map(
        (membership) => membership.family.name,
      ),

      avatar: user.profile?.avatar ?? "",

      // Never expose a phone number unless the user
      // has explicitly enabled mobile-number discovery.
      mobileNumber: user.privacy?.mobileSearchEnabled
        ? user.profile?.phone ?? ""
        : "",
    }));

    return {
      success: true,
      count: results.length,
      results,
    };
  }
}