
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class VoiceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    data: {
      title: string;
      personName: string;
      relationship: string;
      description?: string;
      duration?: number;
      mimeType: string;
      audioData: Buffer;
    },
  ) {
    if (!data.audioData || data.audioData.length === 0) {
      throw new BadRequestException("Audio recording is required.");
    }

    if (data.audioData.length > 15 * 1024 * 1024) {
      throw new BadRequestException("Maximum audio size is 15 MB.");
    }

    if (!data.title?.trim() || !data.personName?.trim() || !data.relationship?.trim()) {
      throw new BadRequestException(
        "Recording name, person's name and relationship are required.",
      );
    }

    if (!data.mimeType?.startsWith("audio/")) {
      throw new BadRequestException("Only audio files are allowed.");
    }

    return this.prisma.voiceRecording.create({
      data: {
        userId,
        title: data.title.trim(),
        personName: data.personName.trim(),
        relationship: data.relationship.trim(),
        description: data.description?.trim() || null,
        duration: Math.max(0, Math.floor(data.duration || 0)),
        mimeType: data.mimeType,
        audioData: new Uint8Array(data.audioData),
      },
      select: {
        id: true,
        title: true,
        personName: true,
        relationship: true,
        description: true,
        mimeType: true,
        duration: true,
        createdAt: true,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.voiceRecording.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        personName: true,
        relationship: true,
        description: true,
        mimeType: true,
        duration: true,
        createdAt: true,
      },
    });
  }

  async findOne(userId: string, id: string) {
    const recording = await this.prisma.voiceRecording.findFirst({
      where: { id, userId },
    });

    if (!recording) {
      throw new NotFoundException("Voice recording not found.");
    }

    return recording;
  }

  async remove(userId: string, id: string) {
    const recording = await this.prisma.voiceRecording.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!recording) {
      throw new NotFoundException("Voice recording not found.");
    }

    await this.prisma.voiceRecording.delete({
      where: { id },
    });

    return { message: "Voice recording deleted successfully." };
  }
}
