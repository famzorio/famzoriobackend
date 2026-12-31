
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

import {
  Gender,
  RelationshipType,
  FamilyPersonLifeStatus,
} from "../../../generated/prisma/client";

export class CreateFamilyPersonDto {
  @IsString()
  @IsNotEmpty()
  familyId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsEnum(FamilyPersonLifeStatus)
  lifeStatus: FamilyPersonLifeStatus;

  @IsEnum(RelationshipType)
  relationshipToMe: RelationshipType;

  // Gmail or other email address for the invitation.
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  invitedEmail?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsDateString()
  dateOfDeath?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
