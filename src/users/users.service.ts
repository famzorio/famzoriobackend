import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {

  constructor(
    private prisma: PrismaService
  ) {}

  async profile(
    userId: string
  ) {

    const user =
      await this.prisma.user.findUnique({

        where: {
          id: userId,
        },

        select: {

          id: true,
          email: true,
          username: true,

          profile: true,
          privacy: true,
          emozone: true,
        },
      });

    if (!user) {
      throw new NotFoundException(
        "User not found"
      );
    }

    return user;
  }

  async updateProfile(
    userId: string,
    data: any
  ) {

    return this.prisma.profile.update({

      where: {
        userId,
      },

      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        displayName: data.displayName,

        dateOfBirth:
          data.dateOfBirth
            ? new Date(data.dateOfBirth)
            : undefined,

        gender: data.gender,

        phone: data.phone,

        bio: data.bio,

        profession:
          data.profession,

        education:
          data.education,

        location:
          data.location,

        village:
          data.village,

        city:
          data.city,

        state:
          data.state,

        country:
          data.country,

        avatar:
          data.avatar,
      },
    });
  }

  async search(
    userId: string,
    query: string
  ) {

    return this.prisma.user.findMany({

      where: {

        id: {
          not: userId,
        },

        privacy: {
          discoveryEnabled: true,
        },

        OR: [

          {
            username: {
              contains: query,
              mode: "insensitive",
            },
          },

          {
            profile: {
              firstName: {
                contains: query,
                mode: "insensitive",
              },
            },
          },

          {
            profile: {
              lastName: {
                contains: query,
                mode: "insensitive",
              },
            },
          },
        ],
      },

      select: {

        id: true,
        username: true,

        profile: true,
      },

      take: 20,
    });
  }
}