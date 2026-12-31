
import { Module } from "@nestjs/common";

import { PrismaModule } from "./prisma/prisma.module";
import { JwtGlobalModule } from "./auth/jwt-global.module";

import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { FamiliesModule } from "./families/families.module";
import { RelationshipsModule } from "./relationships/relationships.module";
import { ConnectionsModule } from "./connections/connections.module";
import { EmozoneModule } from "./emozone/emozone.module";
import { EventsModule } from "./events/events.module";
import { PrivacyModule } from "./privacy/privacy.module";
import { FamilyGraphModule } from "./family-graph/family-graph.module";
import { TemporaryMemoriesModule } from "./temporary-memories/temporary-memories.module";
import { AiModule } from "./ai/ai.module";
import { HealthModule } from "./health/health.module";
import { TraditionsModule } from "./traditions/traditions.module";
import { VoiceModule } from "./voice/voice.module";
import { FamilyPersonModule } from "./family-person/family-person.module";
import { FeedbackModule } from "./feedback/feedback.module";
import { FamilyStoriesModule } from "./family-stories/family-stories.module";

@Module({
  imports: [
    JwtGlobalModule,
    PrismaModule,

    AuthModule,
    UsersModule,
    FamiliesModule,
    RelationshipsModule,
    ConnectionsModule,
    EmozoneModule,
    EventsModule,
    PrivacyModule,
    FamilyGraphModule,
    TemporaryMemoriesModule,
    AiModule,
    HealthModule,
    TraditionsModule,
    VoiceModule,
    FamilyPersonModule,
    FeedbackModule,
    FamilyStoriesModule,
  ],
})
export class AppModule {} ``