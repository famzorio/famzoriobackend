import { Module } from "@nestjs/common";

import { FamilyStoriesController } from "./family-stories.controller";

import { FamilyStoriesService } from "./family-stories.service";

import { PrismaModule } from "../prisma/prisma.module";

import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],
  controllers: [FamilyStoriesController],
  providers: [FamilyStoriesService],
  exports: [FamilyStoriesService],
})
export class FamilyStoriesModule {}