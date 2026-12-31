import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { UsersController } from "./users.controller";
import { UsersService } from "./users.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET,
    }),
  ],
  controllers: [
    UsersController,
  ],
  providers: [
    UsersService,
    JwtGuard,
  ],
})
export class UsersModule {}