import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { FamilyPersonController } from "./family-person.controller";
import { FamilyPersonService } from "./family-person.service";
import { PrismaModule } from "../prisma/prisma.module";
import { EmailModule } from "../email/email.module";

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [FamilyPersonController],
  providers: [FamilyPersonService],
  exports: [FamilyPersonService],
})
export class FamilyPersonModule {}