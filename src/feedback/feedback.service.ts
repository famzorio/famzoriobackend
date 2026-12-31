
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import {
  FeedbackCategory,
} from "../../generated/prisma/client";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // CREATE FEEDBACK
  async create(
    userId: string,
    data: {
      category?: FeedbackCategory;
      subject: string;
      message: string;
      rating?: number;
      page?: string;
    },
  ) {
    const subject = data.subject?.trim();
    const message = data.message?.trim();

    if (!subject) {
      throw new BadRequestException(
        "Feedback subject is required",
      );
    }

    if (!message) {
      throw new BadRequestException(
        "Feedback message is required",
      );
    }

    if (subject.length > 150) {
      throw new BadRequestException(
        "Subject cannot exceed 150 characters",
      );
    }

    if (message.length > 5000) {
      throw new BadRequestException(
        "Message cannot exceed 5000 characters",
      );
    }

    if (
      data.rating !== undefined &&
      (!Number.isInteger(data.rating) ||
        data.rating < 1 ||
        data.rating > 5)
    ) {
      throw new BadRequestException(
        "Rating must be between 1 and 5",
      );
    }

    const feedback = await this.prisma.feedback.create({
      data: {
        userId,
        category: data.category || FeedbackCategory.GENERAL,
        subject,
        message,
        rating: data.rating,
        page: data.page?.trim() || null,
      },
    });

    return {
      success: true,
      message: "Feedback submitted successfully",
      feedback,
    };
  }

  // GET LOGGED-IN USER FEEDBACK
  async findMyFeedback(userId: string) {
    const feedback = await this.prisma.feedback.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      success: true,
      count: feedback.length,
      feedback,
    };
  }

  // GET ONE FEEDBACK
  async findOne(
    userId: string,
    feedbackId: string,
  ) {
    const feedback = await this.prisma.feedback.findUnique({
      where: {
        id: feedbackId,
      },
    });

    if (!feedback) {
      throw new NotFoundException(
        "Feedback not found",
      );
    }

    if (feedback.userId !== userId) {
      throw new ForbiddenException(
        "You cannot access this feedback",
      );
    }

    return {
      success: true,
      feedback,
    };
  }

  // DELETE OWN FEEDBACK
  async remove(
    userId: string,
    feedbackId: string,
  ) {
    const feedback = await this.prisma.feedback.findUnique({
      where: {
        id: feedbackId,
      },
    });

    if (!feedback) {
      throw new NotFoundException(
        "Feedback not found",
      );
    }

    if (feedback.userId !== userId) {
      throw new ForbiddenException(
        "You cannot delete this feedback",
      );
    }

    await this.prisma.feedback.delete({
      where: {
        id: feedbackId,
      },
    });

    return {
      success: true,
      message: "Feedback deleted successfully",
    };
  }
}
