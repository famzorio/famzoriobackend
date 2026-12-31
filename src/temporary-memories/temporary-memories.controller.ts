import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
} from "@nestjs/common";

import { JwtGuard } from "../auth/guards/jwt.guard";

import { TemporaryMemoriesService } from "./temporary-memories.service";
import { CreateMemoryDto } from "./dto/create-memory.dto";

@Controller("temporary-memories")
@UseGuards(JwtGuard)
export class TemporaryMemoriesController {
  constructor(
    private readonly service: TemporaryMemoriesService,
  ) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateMemoryDto) {
    return this.service.create(req.user.id, dto);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.service.findAll(req.user.id);
  }

  @Get(":id")
  findOne(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.service.findOne(req.user.id, id);
  }

  @Put(":id")
  update(
    @Req() req: any,
    @Param("id") id: string,
    @Body() dto: CreateMemoryDto,
  ) {
    return this.service.update(req.user.id, id, dto);
  }

  @Delete(":id")
  remove(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.service.remove(req.user.id, id);
  }
}