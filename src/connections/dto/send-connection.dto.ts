import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";

import {
  RelationshipType,
} from "../../../generated/prisma/client";

export class SendConnectionDto {
  @IsUUID()
  @IsNotEmpty()
  receiverId: string;

  @IsOptional()
  @IsEnum(RelationshipType)
  relationshipType?: RelationshipType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}