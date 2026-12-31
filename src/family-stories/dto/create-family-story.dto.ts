
import {
  IsEnum,
  IsString,
  MaxLength,
  IsInt,
  Min,
  IsOptional,
} from "class-validator";

import { StoryVisibility } from "../../../generated/prisma/client";

export class CreateFamilyStoryDto {
  @IsString()
  @MaxLength(150)
  title: string;

  @IsString()
  content: string;

  @IsEnum(StoryVisibility)
  visibility: StoryVisibility;

  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  generation?: number;
}
