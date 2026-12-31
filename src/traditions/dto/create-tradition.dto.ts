import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
} from "class-validator";

import { TraditionCategory } from "../../../generated/prisma/client";

export class CreateTraditionDto {
  @IsString()
  familyId!: string;

  @IsEnum(TraditionCategory)
  category!: TraditionCategory;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  origin?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsString()
  occasion?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  audioUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}