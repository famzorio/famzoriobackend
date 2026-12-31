import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { EventsController } from "./events.controller";
import { EventsService } from "./events.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: {
        expiresIn: "7d",
      },
    }),
  ],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}