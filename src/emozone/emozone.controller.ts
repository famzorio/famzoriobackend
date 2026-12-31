import {
  Body,
  Controller,
  Get,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";

import { EmozoneService } from "./emozone.service";

import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("emozone")
@UseGuards(JwtGuard)
export class EmozoneController {

  constructor(
    private emozoneService:
      EmozoneService
  ) {}

  @Get()
  get(
    @Req() req: any
  ) {

    return this.emozoneService.get(
      req.user.id
    );
  }

  @Put()
  update(
    @Req() req: any,
    @Body() body: any
  ) {

    return this.emozoneService.update(
      req.user.id,
      body
    );
  }
}