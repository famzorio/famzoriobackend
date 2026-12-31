
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";

import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";

import type { Request } from "express";
import { extname, join } from "path";
import { existsSync, mkdirSync } from "fs";
import { randomUUID } from "crypto";

import { EventsService } from "./events.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("events")
@UseGuards(JwtGuard)
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // Convert relative upload paths into browser-accessible backend URLs.
  private normalizeEventImage<T>(data: T, req: Request): T {
    const backendOrigin = `${req.protocol}://${req.get("host")}`;

    const normalize = (event: any) => {
      if (
        event &&
        typeof event === "object" &&
        typeof event.imageUrl === "string" &&
        event.imageUrl.startsWith("/uploads/")
      ) {
        return {
          ...event,
          imageUrl: `${backendOrigin}${event.imageUrl}`,
        };
      }

      return event;
    };

    if (Array.isArray(data)) {
      return data.map(normalize) as T;
    }

    return normalize(data) as T;
  }

  // CREATE EVENT
  @Post()
  async create(@Req() req: Request, @Body() body: any) {
    const result = await this.eventsService.create(
      (req as any).user.id,
      body,
    );

    return this.normalizeEventImage(result, req);
  }

  // GET MY FAMILIES
  @Get("my-families")
  getMyFamilies(@Req() req: Request) {
    return this.eventsService.getMyFamilies((req as any).user.id);
  }

  // GET MY EVENTS
  @Get("my")
  async getMyEvents(@Req() req: Request) {
    const result = await this.eventsService.getMyEvents(
      (req as any).user.id,
    );

    return this.normalizeEventImage(result, req);
  }

  // GET EVENTS FOR ONE FAMILY
  @Get("family/:familyId")
  async getFamilyEvents(
    @Req() req: Request,
    @Param("familyId") familyId: string,
  ) {
    const result = await this.eventsService.getFamilyEvents(
      (req as any).user.id,
      familyId,
    );

    return this.normalizeEventImage(result, req);
  }

  // GET ONE EVENT
  @Get(":eventId")
  async getEvent(
    @Req() req: Request,
    @Param("eventId") eventId: string,
  ) {
    const result = await this.eventsService.getEvent(
      (req as any).user.id,
      eventId,
    );

    return this.normalizeEventImage(result, req);
  }

  // EDIT EVENT
  @Patch(":eventId")
  async update(
    @Req() req: Request,
    @Param("eventId") eventId: string,
    @Body() body: any,
  ) {
    const result = await this.eventsService.update(
      (req as any).user.id,
      eventId,
      body,
    );

    return this.normalizeEventImage(result, req);
  }

  // DELETE EVENT
  @Delete(":eventId")
  deleteEvent(
    @Req() req: Request,
    @Param("eventId") eventId: string,
  ) {
    return this.eventsService.deleteEvent(
      (req as any).user.id,
      eventId,
    );
  }

  // SHARE EVENT
  @Post(":eventId/share")
  shareEvent(
    @Req() req: Request,
    @Param("eventId") eventId: string,
    @Body() body: any,
  ) {
    return this.eventsService.shareEvent(
      (req as any).user.id,
      eventId,
      body,
    );
  }

  // LIKE / UNLIKE EVENT
  @Post(":eventId/like")
  toggleLike(
    @Req() req: Request,
    @Param("eventId") eventId: string,
  ) {
    return this.eventsService.toggleLike(
      (req as any).user.id,
      eventId,
    );
  }

  // UPLOAD EVENT IMAGE
  @Post(":eventId/image")
  @UseInterceptors(
    FileInterceptor("image", {
      storage: diskStorage({
        destination: (_req, _file, callback) => {
          const uploadPath = join(
            process.cwd(),
            "uploads",
            "events",
          );

          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }

          callback(null, uploadPath);
        },

        filename: (_req, file, callback) => {
          const extension = extname(file.originalname).toLowerCase();
          callback(null, `${randomUUID()}${extension}`);
        },
      }),

      limits: {
        fileSize: 5 * 1024 * 1024,
      },

      fileFilter: (_req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
          return callback(
            new BadRequestException("Only image files are allowed."),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  async uploadImage(
    @Req() req: Request,
    @Param("eventId") eventId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException("Please select an image.");
    }

    const imageUrl = `/uploads/events/${file.filename}`;

    const result = await this.eventsService.updateImage(
      (req as any).user.id,
      eventId,
      imageUrl,
    );

    return this.normalizeEventImage(result, req);
  }
}
