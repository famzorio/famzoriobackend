import {
  Body,
  Controller,
  Get,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";

import { PrivacyService } from "./privacy.service";

import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("privacy")
@UseGuards(JwtGuard)
export class PrivacyController {

  constructor(
    private privacyService:
      PrivacyService
  ) {}

  @Get()
  get(
    @Req() req: any
  ) {

    return this.privacyService.get(
      req.user.id
    );
  }

  @Put()
  update(
    @Req() req: any,
    @Body() body: any
  ) {

    return this.privacyService.update(
      req.user.id,
      body
    );
  }
}