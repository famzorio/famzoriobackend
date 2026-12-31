import {
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  IsInt,
  Min,
  Max,
} from "class-validator";

export enum MemoryMood {
  HAPPY = "HAPPY",
  SAD = "SAD",
  LOVE = "LOVE",
  FUNNY = "FUNNY",
  GRATEFUL = "GRATEFUL",
  MOTIVATED = "MOTIVATED",
  PERSONAL = "PERSONAL",
}

export class CreateMemoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content: string;

  @IsEnum(MemoryMood)
  mood: MemoryMood;

  @IsInt()
  @Min(1)
  @Max(30)
  expiresInDays: number;
}