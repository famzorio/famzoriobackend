import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  UnauthorizedException,
} from "@nestjs/common";

import { JwtGuard } from "../auth/guards/jwt.guard";

import { FamilyStoriesService } from "./family-stories.service";

import { CreateFamilyStoryDto } from "./dto/create-family-story.dto";

import { UpdateFamilyStoryDto } from "./dto/update-family-story.dto";

@Controller("family-stories")
export class FamilyStoriesController {
  constructor(
    private readonly familyStoriesService: FamilyStoriesService,
  ) {}

  private getUserId(req: any): string {
    const userId =
      req.user?.userId ??
      req.user?.sub ??
      req.user?.id;

    if (!userId) {
      throw new UnauthorizedException("Login required.");
    }

    return userId;
  }

  // GET PUBLIC STORIES
  @Get("public")
  getPublicStories() {
    return this.familyStoriesService.getPublicStories();
  }

  // GET PERSONAL FEED
  @UseGuards(JwtGuard)
  @Get("feed")
  getFeed(@Req() req: any) {
    return this.familyStoriesService.getFeed(
      this.getUserId(req),
    );
  }

  // GET MY STORIES
  @UseGuards(JwtGuard)
  @Get("my")
  getMyStories(@Req() req: any) {
    return this.familyStoriesService.getMyStories(
      this.getUserId(req),
    );
  }

  // CREATE STORY
  @UseGuards(JwtGuard)
  @Post()
  create(
    @Req() req: any,
    @Body() dto: CreateFamilyStoryDto,
  ) {
    return this.familyStoriesService.create(
      this.getUserId(req),
      dto,
    );
  }

  // GET SINGLE STORY
  @UseGuards(JwtGuard)
  @Get(":id")
  getOne(
    @Param("id") id: string,
    @Req() req: any,
  ) {
    return this.familyStoriesService.getOne(
      id,
      this.getUserId(req),
    );
  }

  // EDIT STORY
  @UseGuards(JwtGuard)
  @Patch(":id")
  update(
    @Param("id") id: string,
    @Req() req: any,
    @Body() dto: UpdateFamilyStoryDto,
  ) {
    return this.familyStoriesService.update(
      id,
      this.getUserId(req),
      dto,
    );
  }

  // DELETE STORY
  @UseGuards(JwtGuard)
  @Delete(":id")
  delete(
    @Param("id") id: string,
    @Req() req: any,
  ) {
    return this.familyStoriesService.delete(
      id,
      this.getUserId(req),
    );
  }
}