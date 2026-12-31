
import {
  Body,
  Controller,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";

import { AiService } from "./ai.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("ai")
@UseGuards(JwtGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post("chat")
  async chat(
    @Body()
    body: {
      message: string;
      history?: {
        role: "user" | "assistant";
        content: string;
      }[];
    },
    @Req() req: any,
  ) {
    if (!req.user?.id) {
      throw new UnauthorizedException("Please log in to use Famzora AI.");
    }

    return this.aiService.chat(body.message, body.history || []);
  }
}
