import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";

import { TraditionsController } from "./traditions.controller";
import { TraditionsService } from "./traditions.service";

@Module({
  imports: [AuthModule],
  controllers: [TraditionsController],
  providers: [TraditionsService],
  exports: [TraditionsService],
})
export class TraditionsModule {}