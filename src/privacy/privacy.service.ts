import {
  Injectable,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PrivacyService {

  constructor(
    private prisma: PrismaService
  ) {}

  async get(
    userId: string
  ) {

    return this.prisma.privacy.findUnique({

      where: {
        userId,
      },
    });
  }

  async update(
    userId: string,
    data: any
  ) {

    return this.prisma.privacy.update({

      where: {
        userId,
      },

      data: {

        profileVisibility:
          data.profileVisibility,

        locationVisibility:
          data.locationVisibility,

        professionVisibility:
          data.professionVisibility,

        familyVisibility:
          data.familyVisibility,

        discoveryEnabled:
          data.discoveryEnabled,

        aiUsageEnabled:
          data.aiUsageEnabled,
      },
    });
  }
}