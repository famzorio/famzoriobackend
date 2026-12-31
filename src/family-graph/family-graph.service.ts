
import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

import {
  ConnectionStatus,
} from "../../generated/prisma/client";

@Injectable()
export class FamilyGraphService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async getGraph(userId: string) {
    // 1. Get family memberships.
    const memberships =
      await this.prisma.familyMember.findMany({
        where: { userId },
        select: { familyId: true },
      });

    const familyIds = memberships.map(
      (member) => member.familyId,
    );

    // 2. Get families, registered users,
    // unregistered people and their relationships.
    const families = familyIds.length
      ? await this.prisma.family.findMany({
          where: {
            id: { in: familyIds },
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

            people: {
              include: {
                linkedUser: {
                  include: {
                    profile: true,
                  },
                },
              },
            },

            personRelationships: {
              include: {
                personA: true,
                personB: true,
              },
            },
          },
        })
      : [];

    // 3. Get accepted connections independently.
    const acceptedConnections =
      await this.prisma.connectionRequest.findMany({
        where: {
          status: ConnectionStatus.ACCEPTED,
          OR: [
            { senderId: userId },
            { receiverId: userId },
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
          createdAt: "asc",
        },
      });

    const nodesMap = new Map<string, any>();
    const linksMap = new Map<string, any>();

    // Maps FamilyPerson database IDs to graph node IDs.
    const personNodeIds = new Map<string, string>();

    // 4. Add registered user nodes.
    const addUserNode = (
      user: any,
      family?: any,
    ) => {
      if (!user) return;

      const profile = user.profile;

      const firstName =
        profile?.firstName || "";

      const lastName =
        profile?.lastName || "";

      const name =
        `${firstName} ${lastName}`.trim() ||
        user.username ||
        user.email ||
        "Family Member";

      const existing = nodesMap.get(user.id);

      nodesMap.set(user.id, {
        ...(existing || {}),

        id: user.id,
        name,

        username: user.username || null,
        email: user.email || null,

        avatar: profile?.avatar || null,

        firstName: firstName || null,
        lastName: lastName || null,

        familyId: family?.id || existing?.familyId || null,
        familyName: family?.name || existing?.familyName || null,

        type: "person",
        personType: "REGISTERED",

        status: "VERIFIED",
        lifeStatus: "ALIVE",

        dateOfBirth: profile?.dateOfBirth || null,
        dateOfDeath: profile?.dateOfDeath || null,
      });
    };

    // 5. Add unregistered family-person nodes.
    const addFamilyPersonNode = (
      person: any,
      family: any,
    ) => {
      if (!person) return;

      // If the person has a registered account,
      // reuse the registered user's graph node.
      const nodeId = person.linkedUserId
        ? person.linkedUserId
        : `family-person:${person.id}`;

      personNodeIds.set(person.id, nodeId);

      if (person.linkedUser) {
        addUserNode(person.linkedUser, family);
      }

      const existing = nodesMap.get(nodeId);

      const name =
        person.displayName ||
        `${person.firstName || ""} ${person.lastName || ""}`.trim() ||
        "Family Member";

      nodesMap.set(nodeId, {
        ...(existing || {}),

        id: nodeId,
        familyPersonId: person.id,

        name,

        firstName: person.firstName,
        lastName: person.lastName,

        username:
          person.linkedUser?.username ||
          existing?.username ||
          null,

        email:
          person.linkedUser?.email ||
          existing?.email ||
          person.invitedEmail ||
          null,

        avatar:
          person.linkedUser?.profile?.avatar ||
          existing?.avatar ||
          null,

        familyId: family.id,
        familyName: family.name,

        type: "person",

        personType: person.linkedUserId
          ? "REGISTERED"
          : "FAMILY_PERSON",

        status: person.status,
        lifeStatus: person.lifeStatus,

        gender: person.gender || null,

        dateOfBirth: person.dateOfBirth || null,
        dateOfDeath: person.dateOfDeath || null,

        invitedEmail: person.invitedEmail || null,

        isDeceased: person.lifeStatus === "DECEASED",
        isVerified: person.status === "VERIFIED",
      });
    };

    // 6. Add registered relationship links.
    const addRelationshipLink = (
      relationship: any,
      family?: any,
    ) => {
      if (
        !relationship ||
        !relationship.personAId ||
        !relationship.personBId
      ) {
        return;
      }

      if (
        !nodesMap.has(relationship.personAId) ||
        !nodesMap.has(relationship.personBId)
      ) {
        return;
      }

      const linkId = `relationship:${relationship.id}`;

      if (linksMap.has(linkId)) return;

      linksMap.set(linkId, {
        id: linkId,

        source: relationship.personAId,
        target: relationship.personBId,

        relationship: relationship.type,

        verification: relationship.verification,

        familyId:
          family?.id ||
          relationship.familyId ||
          null,

        familyName: family?.name || null,

        type: "REGISTERED_RELATIONSHIP",
      });
    };

    // 7. Add unregistered family-person relationship links.
    const addFamilyPersonRelationshipLink = (
      relationship: any,
      family: any,
    ) => {
      if (!relationship) return;

      const source =
        personNodeIds.get(relationship.personAId);

      const target =
        personNodeIds.get(relationship.personBId);

      if (!source || !target) return;

      if (
        !nodesMap.has(source) ||
        !nodesMap.has(target)
      ) {
        return;
      }

      const linkId =
        `family-person-relationship:${relationship.id}`;

      if (linksMap.has(linkId)) return;

      linksMap.set(linkId, {
        id: linkId,

        source,
        target,

        relationship: relationship.personARelation,

        reverseRelationship:
          relationship.personBRelation,

        familyId: family.id,
        familyName: family.name,

        type: "FAMILY_PERSON_RELATIONSHIP",
      });
    };

    // 8. Process all families.
    for (const family of families) {
      // Registered members.
      for (const member of family.members) {
        addUserNode(member.user, family);
      }

      // Registered relationships.
      for (const relationship of family.relationships) {
        addUserNode(relationship.personA, family);
        addUserNode(relationship.personB, family);

        addRelationshipLink(relationship, family);
      }

      // All family-person records.
      for (const person of family.people) {
        addFamilyPersonNode(person, family);
      }

      // Relationships between family-person records.
      for (const relationship of family.personRelationships) {
        addFamilyPersonRelationshipLink(
          relationship,
          family,
        );
      }
    }

    // 9. Add accepted connections.
    for (const connection of acceptedConnections) {
      addUserNode(connection.sender);
      addUserNode(connection.receiver);

      if (connection.relationship) {
        addRelationshipLink(
          connection.relationship,
        );
      }
    }

    // 10. Return combined graph.
    const nodes = Array.from(nodesMap.values());
    const links = Array.from(linksMap.values());

    const registeredPeople = nodes.filter(
      (node) => node.personType === "REGISTERED",
    ).length;

    const unregisteredPeople = nodes.filter(
      (node) => node.personType === "FAMILY_PERSON",
    ).length;

    const deceasedPeople = nodes.filter(
      (node) => node.lifeStatus === "DECEASED",
    ).length;

    const pendingInvitations = nodes.filter(
      (node) => node.status === "INVITATION_PENDING",
    ).length;

    return {
      nodes,
      links,

      families: families.map((family) => ({
        id: family.id,
        name: family.name,
        description: family.description,
        branches: family.branches,
      })),

      stats: {
        people: nodes.length,
        relationships: links.length,
        families: families.length,

        registeredPeople,
        unregisteredPeople,
        deceasedPeople,
        pendingInvitations,
      },
    };
  }
}
