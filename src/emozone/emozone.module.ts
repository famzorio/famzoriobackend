import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { EmozoneController } from "./emozone.controller";
import { EmozoneService } from "./emozone.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [EmozoneController],
  providers: [EmozoneService],
})
export class EmozoneModule {}