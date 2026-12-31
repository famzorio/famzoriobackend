import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { PrivacyController } from "./privacy.controller";
import { PrivacyService } from "./privacy.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [PrivacyController],
  providers: [PrivacyService],
})
export class PrivacyModule {}