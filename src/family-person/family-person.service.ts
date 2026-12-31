
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import {
  FamilyPersonLifeStatus,
  FamilyPersonStatus,
  FamilyPersonInviteStatus,
  RelationshipType,
} from "../../generated/prisma/client";

import {
  createHash,
  randomBytes,
} from "crypto";

import { PrismaService } from "../prisma/prisma.service";
import { EmailService } from "../email/email.service";

import { CreateFamilyPersonDto } from "./dto/create-family-person.dto";
import { UpdateFamilyPersonDto } from "./dto/update-family-person.dto";

@Injectable()
export class FamilyPersonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  private getInverseRelationship(
    type: RelationshipType,
  ): RelationshipType {
    const inverse: Record<RelationshipType, RelationshipType> = {
      PARENT: RelationshipType.CHILD,
      CHILD: RelationshipType.PARENT,
      SPOUSE: RelationshipType.SPOUSE,
      SIBLING: RelationshipType.SIBLING,
      GRANDPARENT: RelationshipType.GRANDCHILD,
      GRANDCHILD: RelationshipType.GRANDPARENT,
      UNCLE: RelationshipType.NEPHEW,
      AUNT: RelationshipType.NIECE,
      NEPHEW: RelationshipType.UNCLE,
      NIECE: RelationshipType.AUNT,
      COUSIN: RelationshipType.COUSIN,
      OTHER: RelationshipType.OTHER,
    };

    return inverse[type];
  }

  private parseDate(
    value: string | null | undefined,
    fieldName: string,
  ): Date | null {
    if (value === undefined || value === null || value === "") {
      return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(
        `${fieldName} must be a valid date.`,
      );
    }

    return date;
  }

  private getPersonStatus(
    lifeStatus: FamilyPersonLifeStatus,
  ): FamilyPersonStatus {
    if (lifeStatus === FamilyPersonLifeStatus.DECEASED) {
      return FamilyPersonStatus.DECEASED;
    }

    return FamilyPersonStatus.UNVERIFIED;
  }

  private async checkFamilyMembership(
    tx: any,
    familyId: string,
    userId: string,
  ) {
    if (!familyId) {
      throw new BadRequestException("Family ID is required.");
    }

    const membership = await tx.familyMember.findUnique({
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

  private async getOrCreateCurrentPerson(
    tx: any,
    familyId: string,
    userId: string,
  ) {
    const existing = await tx.familyPerson.findFirst({
      where: {
        familyId,
        linkedUserId: userId,
      },
    });

    if (existing) {
      return existing;
    }

    const user = await tx.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const firstName =
      user.profile?.firstName ||
      user.username ||
      "Famzora User";

    const lastName = user.profile?.lastName || null;

    return tx.familyPerson.create({
      data: {
        familyId,
        createdById: userId,
        linkedUserId: userId,
        firstName,
        lastName,
        displayName: [firstName, lastName]
          .filter(Boolean)
          .join(" "),
        lifeStatus: FamilyPersonLifeStatus.ALIVE,
        status: FamilyPersonStatus.VERIFIED,
        gender: user.profile?.gender ?? null,
      },
    });
  }

  async create(
    userId: string,
    dto: CreateFamilyPersonDto,
  ) {
    const firstName = dto.firstName?.trim();
    const lastName = dto.lastName?.trim() || null;

    const invitedEmail =
      dto.invitedEmail?.trim().toLowerCase() || null;

    if (!firstName) {
      throw new BadRequestException(
        "First name is required.",
      );
    }

    if (!dto.familyId) {
      throw new BadRequestException(
        "Family ID is required.",
      );
    }

    if (!dto.relationshipToMe) {
      throw new BadRequestException(
        "Relationship to you is required.",
      );
    }

    const dateOfBirth = this.parseDate(
      dto.dateOfBirth,
      "Date of birth",
    );

    const dateOfDeath = this.parseDate(
      dto.dateOfDeath,
      "Date of death",
    );

    if (
      dto.lifeStatus === FamilyPersonLifeStatus.DECEASED &&
      !dateOfDeath
    ) {
      throw new BadRequestException(
        "Date of death is required for a deceased person.",
      );
    }

    if (
      dto.lifeStatus === FamilyPersonLifeStatus.ALIVE &&
      dateOfDeath
    ) {
      throw new BadRequestException(
        "A living person cannot have a date of death.",
      );
    }

    if (
      invitedEmail &&
      dto.lifeStatus !== FamilyPersonLifeStatus.ALIVE
    ) {
      throw new BadRequestException(
        "Invitations can only be sent to living family members.",
      );
    }

    if (
      dateOfBirth &&
      dateOfDeath &&
      dateOfBirth > dateOfDeath
    ) {
      throw new BadRequestException(
        "Date of birth cannot be after date of death.",
      );
    }

    const rawToken = invitedEmail
      ? randomBytes(32).toString("hex")
      : null;

    const tokenHash = rawToken
      ? createHash("sha256")
          .update(rawToken)
          .digest("hex")
      : null;

    const frontendUrl =
      process.env.FRONTEND_URL?.replace(/\/$/, "");

    if (invitedEmail && !frontendUrl) {
      throw new BadRequestException(
        "FRONTEND_URL is missing from your environment configuration.",
      );
    }

    const result = await this.prisma.$transaction(
      async (tx) => {
        await this.checkFamilyMembership(
          tx,
          dto.familyId,
          userId,
        );

        // An existing Famzora account must use the
        // registered-user Connections workflow.
        if (invitedEmail) {
          const registeredUser = await tx.user.findUnique({
            where: { email: invitedEmail },
            select: { id: true },
          });

          if (registeredUser) {
            throw new BadRequestException(
              "This email already belongs to a Famzora account. Search for this person and send a connection request instead.",
            );
          }

          const existingPerson =
            await tx.familyPerson.findFirst({
              where: {
                familyId: dto.familyId,
                invitedEmail,
              },
            });

          if (existingPerson) {
            throw new BadRequestException(
              "An invitation or family-person record already exists for this email in this family.",
            );
          }
        }

        const currentPerson =
          await this.getOrCreateCurrentPerson(
            tx,
            dto.familyId,
            userId,
          );

        const sender = await tx.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        });

        if (!sender) {
          throw new NotFoundException("User not found.");
        }

        const senderName =
          sender.profile?.displayName ||
          [
            sender.profile?.firstName,
            sender.profile?.lastName,
          ]
            .filter(Boolean)
            .join(" ") ||
          sender.username;

        const displayName = [firstName, lastName]
          .filter(Boolean)
          .join(" ");

        const newPerson = await tx.familyPerson.create({
          data: {
            familyId: dto.familyId,
            createdById: userId,
            firstName,
            lastName,
            displayName,
            gender: dto.gender,
            lifeStatus: dto.lifeStatus,
            status: invitedEmail
              ? FamilyPersonStatus.INVITATION_PENDING
              : this.getPersonStatus(dto.lifeStatus),
            invitedEmail,
            dateOfBirth,
            dateOfDeath,
            notes: dto.notes?.trim() || null,
          },
        });

        const inverse = this.getInverseRelationship(
          dto.relationshipToMe,
        );

        // Store each pair in a consistent ID order.
        const personAFirst =
          currentPerson.id < newPerson.id;

        const personAId = personAFirst
          ? currentPerson.id
          : newPerson.id;

        const personBId = personAFirst
          ? newPerson.id
          : currentPerson.id;

        const personARelation = personAFirst
  ? dto.relationshipToMe
  : inverse;

const personBRelation = personAFirst
  ? inverse
  : dto.relationshipToMe;

        const relationship =
          await tx.familyPersonRelationship.create({
            data: {
              familyId: dto.familyId,
              personAId,
              personBId,
              personARelation,
              personBRelation,
              createdById: userId,
            },
          });

        const invitation =
          invitedEmail && tokenHash
            ? await tx.familyPersonInvite.create({
                data: {
                  familyPersonId: newPerson.id,
                  senderId: userId,
                  invitedEmail,
                  tokenHash,
                  status: FamilyPersonInviteStatus.PENDING,
                  expiresAt: new Date(
                    Date.now() +
                      7 * 24 * 60 * 60 * 1000,
                  ),
                },
              })
            : null;

        return {
          person: newPerson,
          relationship,
          invitation,
          senderName,
        };
      },
    );

    let emailSent = false;

    if (
      invitedEmail &&
      rawToken &&
      result.invitation &&
      frontendUrl
    ) {
      const invitationUrl =
        `${frontendUrl}/family-invitation?token=${rawToken}`;

      try {
        await this.emailService.sendFamilyPersonInvitation(
          invitedEmail,
          result.person.displayName,
          result.senderName,
          invitationUrl,
        );

        emailSent = true;
      } catch (error) {
        await this.prisma.$transaction(async (tx) => {
          await tx.familyPersonInvite.update({
            where: {
              id: result.invitation!.id,
            },
            data: {
              status: FamilyPersonInviteStatus.CANCELLED,
            },
          });

          await tx.familyPerson.update({
            where: {
              id: result.person.id,
            },
            data: {
              status: FamilyPersonStatus.UNVERIFIED,
            },
          });
        });

        throw new BadRequestException(
          "The family member was created, but the invitation email could not be sent. Please try again.",
        );
      }
    }

    return {
      success: true,
      message: emailSent
        ? "Family person created and invitation email sent successfully."
        : "Family person created successfully.",
      person: result.person,
      relationship: result.relationship,
      invitation: invitedEmail
        ? {
            email: invitedEmail,
            emailSent,
            expiresInDays: 7,
          }
        : null,
    };
  }

  async findAll(
    userId: string,
    familyId: string,
  ) {
    await this.checkFamilyMembership(
      this.prisma,
      familyId,
      userId,
    );

    return this.prisma.familyPerson.findMany({
      where: { familyId },
      include: {
        personARelationships: true,
        personBRelationships: true,
        invitations: {
          select: {
            id: true,
            invitedEmail: true,
            status: true,
            expiresAt: true,
            acceptedAt: true,
            emailVerifiedAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }

  async update(
    userId: string,
    personId: string,
    dto: UpdateFamilyPersonDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const person = await tx.familyPerson.findUnique({
        where: { id: personId },
      });

      if (!person) {
        throw new NotFoundException(
          "Family person not found.",
        );
      }

      await this.checkFamilyMembership(
        tx,
        person.familyId,
        userId,
      );

      if (
        person.linkedUserId &&
        person.linkedUserId !== userId
      ) {
        throw new ForbiddenException(
          "A linked person's personal record cannot be edited by another family member.",
        );
      }

      const lifeStatus =
        dto.lifeStatus ?? person.lifeStatus;

      const dateOfBirth =
        dto.dateOfBirth !== undefined
          ? this.parseDate(dto.dateOfBirth, "Date of birth")
          : person.dateOfBirth;

      let dateOfDeath =
        dto.dateOfDeath !== undefined
          ? this.parseDate(dto.dateOfDeath, "Date of death")
          : person.dateOfDeath;

      if (lifeStatus === FamilyPersonLifeStatus.ALIVE) {
        dateOfDeath = null;
      }

      if (
        lifeStatus === FamilyPersonLifeStatus.DECEASED &&
        !dateOfDeath
      ) {
        throw new BadRequestException(
          "Date of death is required for a deceased person.",
        );
      }

      if (
        dateOfBirth &&
        dateOfDeath &&
        dateOfBirth > dateOfDeath
      ) {
        throw new BadRequestException(
          "Date of birth cannot be after date of death.",
        );
      }

      const firstName =
        dto.firstName?.trim() ?? person.firstName;

      if (!firstName) {
        throw new BadRequestException(
          "First name is required.",
        );
      }

      const lastName =
        dto.lastName !== undefined
          ? dto.lastName.trim() || null
          : person.lastName;

      let status: FamilyPersonStatus;

      if (person.linkedUserId) {
        status = FamilyPersonStatus.VERIFIED;
      } else if (
        lifeStatus === FamilyPersonLifeStatus.DECEASED
      ) {
        status = FamilyPersonStatus.DECEASED;
      } else {
        const pendingInvitation =
          await tx.familyPersonInvite.findFirst({
            where: {
              familyPersonId: personId,
              status: FamilyPersonInviteStatus.PENDING,
              expiresAt: { gt: new Date() },
            },
          });

        status = pendingInvitation
          ? FamilyPersonStatus.INVITATION_PENDING
          : FamilyPersonStatus.UNVERIFIED;
      }

      if (lifeStatus === FamilyPersonLifeStatus.DECEASED) {
        await tx.familyPersonInvite.updateMany({
          where: {
            familyPersonId: personId,
            status: FamilyPersonInviteStatus.PENDING,
          },
          data: {
            status: FamilyPersonInviteStatus.CANCELLED,
          },
        });
      }

      return tx.familyPerson.update({
        where: { id: personId },
        data: {
          firstName,
          lastName,
          displayName: [firstName, lastName]
            .filter(Boolean)
            .join(" "),
          gender: dto.gender,
          lifeStatus,
          status,
          dateOfBirth,
          dateOfDeath,
          notes: dto.notes,
        },
      });
    });
  }
}
