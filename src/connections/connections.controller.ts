
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";

import { ConnectionsService } from "./connections.service";
import { JwtGuard } from "../auth/guards/jwt.guard";

@Controller("connections")
@UseGuards(JwtGuard)
export class ConnectionsController {
  constructor(
    private readonly connectionsService: ConnectionsService,
  ) {}

  // ==========================================
  // 1. SEND CONNECTION REQUEST
  // ==========================================

  @Post("send")
  send(
    @Req() req: any,
    @Body()
    body: {
      receiverId?: string;
      relationshipId?: string;
      inviteEmail?: string;
      invitePhone?: string;
      inviteUsername?: string;
      relationshipType?: string;
      message?: string;
    },
  ) {
    return this.connectionsService.send(
      req.user.id,
      body.receiverId,
      body.relationshipId,
      body.inviteEmail,
      body.invitePhone,
      body.inviteUsername,
      body.relationshipType,
      body.message,
    );
  }

  // ==========================================
  // 2. RECEIVED CONNECTION REQUESTS
  // ==========================================

  @Get("received")
  received(@Req() req: any) {
    return this.connectionsService.received(
      req.user.id,
    );
  }

  // ==========================================
  // 3. SENT CONNECTION REQUESTS
  // ==========================================

  @Get("sent")
  sent(@Req() req: any) {
    return this.connectionsService.sent(
      req.user.id,
    );
  }

  // ==========================================
  // 4. ACCEPTED CONNECTIONS
  // ==========================================

  @Get("accepted")
  accepted(@Req() req: any) {
    return this.connectionsService.accepted(
      req.user.id,
    );
  }

  // ==========================================
  // 5. ACCEPT CONNECTION REQUEST
  // ==========================================

  @Post(":id/accept")
  accept(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.connectionsService.respond(
      req.user.id,
      id,
      "ACCEPTED",
    );
  }

  // ==========================================
  // 6. REJECT CONNECTION REQUEST
  // ==========================================

  @Post(":id/reject")
  reject(
    @Req() req: any,
    @Param("id") id: string,
  ) {
    return this.connectionsService.respond(
      req.user.id,
      id,
      "REJECTED",
    );
  }

  // ==========================================
  // 7. SEARCH RELATIVES
  // ==========================================

  @Get("search")
  searchRelatives(
    @Req() req: any,
    @Query()
    filters: {
      firstName?: string;
      lastName?: string;
      famzoraId?: string;
      grandfatherName?: string;
      grandmotherName?: string;
      fatherName?: string;
      motherName?: string;
      familyName?: string;
      nativePlace?: string;
      birthplace?: string;
      currentLocation?: string;
      profession?: string;
      industry?: string;
      mobileNumber?: string;
    },
  ) {
    return this.connectionsService.searchRelatives(
      req.user.id,
      filters,
    );
  }
}
