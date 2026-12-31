import {
  Body,
  Controller,
  Get,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";

import { UsersService } from "./users.service";

import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("users")
@UseGuards(JwtGuard)
export class UsersController {

  constructor(
    private usersService: UsersService
  ) {}

  @Get("profile")
  profile(
    @Req() req: any
  ) {

    return this.usersService.profile(
      req.user.id
    );
  }

  @Put("profile")
  updateProfile(
    @Req() req: any,
    @Body() body: any
  ) {

    return this.usersService.updateProfile(
      req.user.id,
      body
    );
  }

  @Get("search")
  search(
    @Req() req: any,
    @Query("q") q: string
  ) {

    return this.usersService.search(
      req.user.id,
      q || ""
    );
  }
}