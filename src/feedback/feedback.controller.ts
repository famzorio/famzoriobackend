
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";

import { FeedbackService } from "./feedback.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("feedback")
@UseGuards(JwtGuard)
export class FeedbackController {
  constructor(
    private readonly feedbackService: FeedbackService,
  ) {}

  // SUBMIT FEEDBACK
  @Post()
  create(
    @Req() req: any,
    @Body()
    body: {
      category?: any;
      subject: string;
      message: string;
      rating?: number;
      page?: string;
    },
  ) {
    return this.feedbackService.create(
      req.user.id,
      body,
    );
  }

  // MY FEEDBACK
  @Get("my")
  findMyFeedback(@Req() req: any) {
    return this.feedbackService.findMyFeedback(
      req.user.id,
    );
  }

  // SINGLE FEEDBACK
  @Get(":id")
  findOne(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.feedbackService.findOne(
      req.user.id,
      id,
    );
  }

  // DELETE FEEDBACK
  @Delete(":id")
  remove(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.feedbackService.remove(
      req.user.id,
      id,
    );
  }
}
