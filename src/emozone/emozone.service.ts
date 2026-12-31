import {
  Injectable,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class EmozoneService {

  constructor(
    private prisma: PrismaService
  ) {}

  async get(
    userId: string
  ) {

    return this.prisma.emozone.findUnique({

      where: {
        userId,
      },
    });
  }

  async update(
    userId: string,
    data: any
  ) {

    return this.prisma.emozone.upsert({

      where: {
        userId,
      },

      create: {

        userId,

        story:
          data.story,

        interests:
          data.interests || [],

        skills:
          data.skills || [],

        profession:
          data.profession,

        dreams:
          data.dreams,

        importantMoments:
          data.importantMoments || [],
      },

      update: {

        story:
          data.story,

        interests:
          data.interests || [],

        skills:
          data.skills || [],

        profession:
          data.profession,

        dreams:
          data.dreams,

        importantMoments:
          data.importantMoments || [],
      },
    });
  }
}