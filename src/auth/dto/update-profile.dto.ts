import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { IsDateString } from "class-validator";

export class UpdateProfileDto {
  // User account fields
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  username?: string;

  // Profile identity
  @IsOptional() @IsString() @MaxLength(80)
  firstName?: string;

  @IsOptional() @IsString() @MaxLength(80)
  lastName?: string;

  @IsOptional() @IsString() @MaxLength(120)
  displayName?: string;

  @IsOptional() @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsIn(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"])
  gender?: string;

  @IsOptional() @IsString() @MaxLength(30)
  phone?: string;

  @IsOptional() @IsString() @MaxLength(20)
  bloodGroup?: string;

  @IsOptional() @IsString() @MaxLength(1000)
  bio?: string;

  // Education and work
  @IsOptional() @IsString() @MaxLength(120)
  profession?: string;

  @IsOptional() @IsString() @MaxLength(160)
  education?: string;

  // Location
  @IsOptional() @IsString() @MaxLength(160)
  nativePlace?: string;

  @IsOptional() @IsString() @MaxLength(250)
  address?: string;

  @IsOptional() @IsString() @MaxLength(100)
  village?: string;

  @IsOptional() @IsString() @MaxLength(100)
  city?: string;

  @IsOptional() @IsString() @MaxLength(100)
  state?: string;

  @IsOptional() @IsString() @MaxLength(100)
  country?: string;

  @IsOptional() @IsString() @MaxLength(20)
  postalCode?: string;

  // Family details
  @IsOptional() @IsString() @MaxLength(120)
  fatherName?: string;

  @IsOptional() @IsString() @MaxLength(120)
  motherName?: string;

  @IsOptional() @IsString() @MaxLength(30)
  maritalStatus?: string;

  @IsOptional() @IsString() @MaxLength(120)
  spouseName?: string;

  // Culture and language
  @IsOptional() @IsString() @MaxLength(80)
  motherTongue?: string;

  @IsOptional() @IsString() @MaxLength(250)
  languages?: string;
}
