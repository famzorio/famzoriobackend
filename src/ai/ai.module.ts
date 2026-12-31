import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { AiController } from "./ai.controller";
import { AiService } from "./ai.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}