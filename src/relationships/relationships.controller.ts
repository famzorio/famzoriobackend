import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";

import { RelationshipsService } from "./relationships.service";

import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("relationships")
@UseGuards(JwtGuard)
export class RelationshipsController {

  constructor(
    private relationshipsService:
      RelationshipsService
  ) {}

  @Post()
  create(
    @Req() req: any,
    @Body() body: any
  ) {

    return this.relationshipsService.create(
      req.user.id,
      body
    );
  }

  @Get("family/:familyId")
  familyTree(
    @Req() req: any,
    @Param("familyId") familyId: string
  ) {

    return this.relationshipsService.familyTree(
      req.user.id,
      familyId
    );
  }

  @Post(":id/verify")
  verify(
    @Req() req: any,
    @Param("id") id: string,
    @Body() body: any
  ) {

    return this.relationshipsService.verify(
      req.user.id,
      id,
      body.status
    );
  }
}