import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";

import { TraditionsService } from "./traditions.service";

import { JwtGuard } from "../auth/guards/jwt.guard";

import { CreateTraditionDto } from "./dto/create-tradition.dto";
import { UpdateTraditionDto } from "./dto/update-tradition.dto";

import { TraditionCategory } from "../../generated/prisma/client";

@Controller("traditions")
@UseGuards(JwtGuard)
export class TraditionsController {
  constructor(
    private readonly traditionsService: TraditionsService,
  ) {}

  // Get user's families
  @Get("families")
  getFamilies(@Req() req: any) {
    return this.traditionsService.getFamilies(req.user.id);
  }

  // Get family traditions
  @Get("family/:familyId")
  findAll(
    @Req() req: any,
    @Param("familyId") familyId: string,
    @Query("category") category?: TraditionCategory,
  ) {
    return this.traditionsService.findAll(
      req.user.id,
      familyId,
      category,
    );
  }

  // Add tradition
  @Post()
  create(
    @Req() req: any,
    @Body() body: CreateTraditionDto,
  ) {
    return this.traditionsService.create(
      req.user.id,
      body,
    );
  }

  // Get one tradition
  @Get(":id")
  findOne(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.traditionsService.findOne(
      req.user.id,
      id,
    );
  }

  // Update tradition
  @Patch(":id")
  update(
    @Req() req: any,
    @Param("id") id: string,
    @Body() body: UpdateTraditionDto,
  ) {
    return this.traditionsService.update(
      req.user.id,
      id,
      body,
    );
  }

  // Delete tradition
  @Delete(":id")
  remove(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.traditionsService.remove(
      req.user.id,
      id,
    );
  }
}