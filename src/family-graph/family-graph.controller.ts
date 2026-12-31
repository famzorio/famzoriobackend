
import {
  Controller,
  Get,
  Req,
  UseGuards,
} from "@nestjs/common";

import { FamilyGraphService } from "./family-graph.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("family-graph")
@UseGuards(JwtGuard)
export class FamilyGraphController {
  constructor(
    private readonly familyGraphService: FamilyGraphService,
  ) {}

  @Get()
  async getGraph(@Req() req: any) {
    return this.familyGraphService.getGraph(
      req.user.id,
    );
  }
}
