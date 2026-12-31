import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";

import { FamiliesService } from "./families.service";

import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("families")
@UseGuards(JwtGuard)
export class FamiliesController {

  constructor(
    private familiesService:
      FamiliesService
  ) {}

  @Post()
  create(
    @Req() req: any,
    @Body() body: any
  ) {

    return this.familiesService.create(
      req.user.id,
      body.name,
      body.description
    );
  }

  @Get(":id")
  get(
    @Req() req: any,
    @Param("id") familyId: string
  ) {

    return this.familiesService.get(
      req.user.id,
      familyId
    );
  }

  @Post(":id/members")
  addMember(
    @Req() req: any,
    @Param("id") familyId: string,
    @Body() body: any
  ) {

    return this.familiesService.addMember(
      req.user.id,
      familyId,
      body.userId
    );
  }

  @Post(":id/branches")
  createBranch(
    @Req() req: any,
    @Param("id") familyId: string,
    @Body() body: any
  ) {
    return this.familiesService.createBranch(
      req.user.id,
      familyId,
      body.name,
      body.description
    );
  }
}