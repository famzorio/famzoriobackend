import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";

import { JwtService } from "@nestjs/jwt";
import { OAuth2Client } from "google-auth-library";

import { randomInt } from "crypto";
import * as bcrypt from "bcrypt";

import { PrismaService } from "../prisma/prisma.service";
import { EmailService } from "../email/email.service";

import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";

@Injectable()
export class AuthService {
  private googleClient: OAuth2Client;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {
    this.googleClient = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
    );
  }

  // =====================================================
  // REGISTER - SEND OTP
  // =====================================================

  async register(dto: RegisterDto) {
    const {
      email,
      password,
      firstName,
      lastName,
      username,
    } = dto as any;

    const normalizedEmail = String(email).trim().toLowerCase();

    if (!normalizedEmail || !password || !firstName) {
      throw new BadRequestException(
        "Email, password and first name are required",
      );
    }

    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          ...(username ? [{ username }] : []),
        ],
      },
    });

    if (existingUser) {
      throw new ConflictException(
        "Email or username already exists",
      );
    }

    const existingVerification =
      await this.prisma.emailVerification.findUnique({
        where: { email: normalizedEmail },
      });

    if (
      existingVerification &&
      existingVerification.expiresAt > new Date()
    ) {
      throw new BadRequestException(
        "An OTP has already been sent. Please use the existing OTP.",
      );
    }

    const generatedUsername =
      username || await this.generateUniqueUsername(firstName);

    const hashedPassword = await bcrypt.hash(password, 12);

    const otp = randomInt(100000, 1000000).toString();

    const codeHash = await bcrypt.hash(otp, 10);

    const expiresAt = new Date(Date.now() + 60 * 1000);

    await this.prisma.emailVerification.upsert({
      where: { email: normalizedEmail },

      create: {
        email: normalizedEmail,
        codeHash,
        expiresAt,
        attempts: 0,
        registrationData: {
          email: normalizedEmail,
          password: hashedPassword,
          username: generatedUsername,
          firstName,
          lastName: lastName || "",
        },
      },

      update: {
        codeHash,
        expiresAt,
        attempts: 0,
        registrationData: {
          email: normalizedEmail,
          password: hashedPassword,
          username: generatedUsername,
          firstName,
          lastName: lastName || "",
        },
      },
    });

    try {
      await this.emailService.sendVerificationCode(
        normalizedEmail,
        otp,
      );
    } catch (error) {
      await this.prisma.emailVerification.deleteMany({
        where: { email: normalizedEmail },
      });

      throw new InternalServerErrorException(
        "Unable to send verification email. Please try again.",
      );
    }

    return {
      success: true,
      message: "OTP sent successfully to your email",
      email: normalizedEmail,
      expiresIn: 60,
    };
  }

  // =====================================================
  // VERIFY EMAIL OTP - CREATE ACCOUNT
  // =====================================================

  async verifyEmail(dto: { email: string; code: string }) {
    const email = dto.email.trim().toLowerCase();
    const code = dto.code.trim();

    if (!/^\d{6}$/.test(code)) {
      throw new BadRequestException(
        "Please enter a valid six-digit OTP",
      );
    }

    const verification =
      await this.prisma.emailVerification.findUnique({
        where: { email },
      });

    if (!verification) {
      throw new BadRequestException(
        "OTP not found. Please register again.",
      );
    }

    if (verification.expiresAt <= new Date()) {
      await this.prisma.emailVerification.deleteMany({
        where: { email },
      });

      throw new BadRequestException(
        "OTP expired. Please register again.",
      );
    }

    if (verification.attempts >= 5) {
      await this.prisma.emailVerification.deleteMany({
        where: { email },
      });

      throw new BadRequestException(
        "Too many incorrect attempts. Please register again.",
      );
    }

    const isValid = await bcrypt.compare(
      code,
      verification.codeHash,
    );

    if (!isValid) {
      await this.prisma.emailVerification.update({
        where: { email },
        data: {
          attempts: { increment: 1 },
        },
      });

      throw new BadRequestException("Incorrect OTP");
    }

    const registration = verification.registrationData as {
      email: string;
      password: string;
      username: string;
      firstName: string;
      lastName: string;
    };

    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: registration.email },
          { username: registration.username },
        ],
      },
    });

    if (existingUser) {
      throw new ConflictException(
        "Email or username already exists",
      );
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: registration.email,
          username: registration.username,
          password: registration.password,

          profile: {
            create: {
              firstName: registration.firstName,
              lastName: registration.lastName,
            },
          },

          privacy: {
            create: {},
          },

          emozone: {
            create: {
              interests: [],
              skills: [],
              importantMoments: [],
            },
          },
        },

        include: {
          profile: true,
          privacy: true,
          emozone: true,
        },
      });

      await tx.emailVerification.delete({
        where: { email },
      });

      return createdUser;
    });

    const token = await this.createToken(user);

    return {
      success: true,
      message: "Email verified and account created successfully",
      token,
      user,
    };
  }

  // =====================================================
  // RESEND OTP
  // =====================================================

  async resendOtp(dto: { email: string }) {
    const email = dto.email.trim().toLowerCase();

    const verification =
      await this.prisma.emailVerification.findUnique({
        where: { email },
      });

    if (!verification) {
      throw new BadRequestException(
        "Registration not found. Please register again.",
      );
    }

    if (verification.expiresAt > new Date()) {
      throw new BadRequestException(
        "Your current OTP is still valid. Please wait until it expires.",
      );
    }

    const registration = verification.registrationData as {
      email: string;
      password: string;
      username: string;
      firstName: string;
      lastName: string;
    };

    const otp = randomInt(100000, 1000000).toString();
    const codeHash = await bcrypt.hash(otp, 10);

    await this.prisma.emailVerification.update({
      where: { email },
      data: {
        codeHash,
        expiresAt: new Date(Date.now() + 60 * 1000),
        attempts: 0,
      },
    });

    try {
      await this.emailService.sendVerificationCode(email, otp);
    } catch {
      throw new InternalServerErrorException(
        "Unable to resend OTP. Please try again.",
      );
    }

    return {
      success: true,
      message: "A new OTP has been sent to your email",
      email,
      expiresIn: 60,
    };
  }

  // =====================================================
  // NORMAL LOGIN
  // =====================================================

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
        privacy: true,
        emozone: true,
      },
    });

    if (!user || !user.password) {
      throw new UnauthorizedException(
        "Invalid email or password",
      );
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(
        "Invalid email or password",
      );
    }

    const token = await this.createToken(user);

    return {
      success: true,
      message: "Login successful",
      token,
      user,
    };
  }

  // =====================================================
  // GOOGLE LOGIN - NO OTP REQUIRED
  // =====================================================

  async googleLogin(dto: { credential: string }) {
    if (!dto.credential) {
      throw new BadRequestException(
        "Google credential is required",
      );
    }

    const ticket = await this.googleClient.verifyIdToken({
      idToken: dto.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      throw new UnauthorizedException(
        "Google email is not verified",
      );
    }

    const email = payload.email.toLowerCase();

    const googleId = payload.sub;

    const firstName =
      payload.given_name || payload.name || "User";

    const lastName = payload.family_name || "";

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { googleId },
        ],
      },
      include: {
        profile: true,
        privacy: true,
        emozone: true,
      },
    });

    if (user) {
      if (!user.googleId) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { googleId },
          include: {
            profile: true,
            privacy: true,
            emozone: true,
          },
        });
      }
    } else {
      const username =
        await this.generateUniqueUsername(firstName);

      user = await this.prisma.user.create({
        data: {
          email,
          username,
          googleId,
          password: null,

          profile: {
            create: {
              firstName,
              lastName,
            },
          },

          privacy: {
            create: {},
          },

          emozone: {
            create: {
              interests: [],
              skills: [],
              importantMoments: [],
            },
          },
        },

        include: {
          profile: true,
          privacy: true,
          emozone: true,
        },
      });
    }

    const token = await this.createToken(user);

    return {
      success: true,
      message: "Google login successful",
      token,
      user,
    };
  }

  // =====================================================
  // GET CURRENT USER
  // =====================================================

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },

      include: {
        profile: true,
        privacy: true,
        emozone: true,

        familyMembers: {
          include: {
            family: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    return user;
  }

  // =====================================================
  // UPDATE PROFILE
  // =====================================================

  async updateProfile(
  userId: string,
  data: any,
  file?: Express.Multer.File,
) {
  const profileData = { ...data };

  if (file) {
    profileData.avatar = `/uploads/${file.filename}`;
  }

  const user = await this.prisma.user.update({
    where: { id: userId },
    data: {
      profile: {
        update: profileData,
      },
    },
    include: {
      profile: true,
      privacy: true,
      emozone: true,
    },
  });

  return {
    success: true,
    message: "Profile updated successfully",
    user,
  };
}

  // =====================================================
  // GENERATE UNIQUE USERNAME
  // =====================================================

  private async generateUniqueUsername(
    firstName: string,
  ): Promise<string> {
    const base = firstName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    let username = base || "famzora";

    let exists = await this.prisma.user.findUnique({
      where: { username },
    });

    while (exists) {
      username = `${base || "famzora"}${randomInt(1000, 999999)}`;

      exists = await this.prisma.user.findUnique({
        where: { username },
      });
    }

    return username;
  }

  // =====================================================
  // CREATE JWT TOKEN
  // =====================================================

  private async createToken(user: {
    id: string;
    email: string;
    username: string;
  }) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      username: user.username,
    });
  }
}