
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  Res,
  ParseUUIDPipe,
  BadRequestException,
} from "@nestjs/common";

import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import type { Response } from "express";

import { VoiceService } from "./voice.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("voice")
@UseGuards(JwtGuard)
export class VoiceController {
  constructor(private readonly voiceService: VoiceService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor("audio", {
      storage: memoryStorage(),
      limits: { fileSize: 15 * 1024 * 1024 },
    }),
  )
  async create(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    if (!file) {
      throw new BadRequestException("Audio file is required.");
    }

    return this.voiceService.create(req.user.id, {
      title: body.title,
      personName: body.personName,
      relationship: body.relationship,
      description: body.description,
      duration: Number(body.duration || 0),
      mimeType: file.mimetype,
      audioData: file.buffer,
    });
  }

  @Get()
  async findAll(@Req() req: any) {
    return this.voiceService.findAll(req.user.id);
  }

  @Get(":id/audio")
  async getAudio(
    @Req() req: any,
    @Param("id", ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const recording = await this.voiceService.findOne(req.user.id, id);

    res.set({
      "Content-Type": recording.mimeType,
      "Content-Length": recording.audioData.length,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    return res.send(recording.audioData);
  }

  @Delete(":id")
  async remove(
    @Req() req: any,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.voiceService.remove(req.user.id, id);
  }
}
