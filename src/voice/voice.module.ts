import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { VoiceController } from "./voice.controller";
import { VoiceService } from "./voice.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [VoiceController],
  providers: [VoiceService],
})
export class VoiceModule {}