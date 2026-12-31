
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";

import { FamilyPersonService } from "./family-person.service";

import { CreateFamilyPersonDto } from "./dto/create-family-person.dto";
import { UpdateFamilyPersonDto } from "./dto/update-family-person.dto";

import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("family-people")
@UseGuards(JwtGuard)
export class FamilyPersonController {
  constructor(
    private readonly familyPersonService: FamilyPersonService,
  ) {}

  @Post()
  create(
    @Req() req: any,
    @Body() dto: CreateFamilyPersonDto,
  ) {
    return this.familyPersonService.create(
      req.user.id,
      dto,
    );
  }

  @Get()
  findAll(
    @Req() req: any,
    @Query("familyId") familyId: string,
  ) {
    return this.familyPersonService.findAll(
      req.user.id,
      familyId,
    );
  }

  @Patch(":id")
  update(
    @Req() req: any,
    @Param("id") id: string,
    @Body() dto: UpdateFamilyPersonDto,
  ) {
    return this.familyPersonService.update(
      req.user.id,
      id,
      dto,
    );
  }
}
