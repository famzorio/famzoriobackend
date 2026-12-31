import { Module } from "@nestjs/common";
import { FamilyGraphController } from "./family-graph.controller";
import { FamilyGraphService } from "./family-graph.service";
import { AuthModule } from "../auth/auth.module";

@Module({
  imports: [AuthModule],
  controllers: [FamilyGraphController],
  providers: [FamilyGraphService],
})
export class FamilyGraphModule {}