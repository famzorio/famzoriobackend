import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";

import { TemporaryMemoriesController } from "./temporary-memories.controller";
import { TemporaryMemoriesService } from "./temporary-memories.service";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || "famzora-development-secret",
      signOptions: { expiresIn: "7d" },
    }),
  ],
  controllers: [TemporaryMemoriesController],
  providers: [TemporaryMemoriesService],
})
export class TemporaryMemoriesModule {}