
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";

import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";

import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { GoogleAuthDto } from "./dto/google-auth.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { JwtGuard } from "./guards/jwt.guard";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // REGISTER - SEND OTP
  @Post("register")
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // VERIFY EMAIL OTP - CREATE ACCOUNT
  @Post("verify-email")
  verifyEmail(
    @Body()
    dto: {
      email: string;
      code: string;
    },
  ) {
    if (!dto.email || !dto.code) {
      throw new BadRequestException(
        "Email and verification code are required",
      );
    }

    return this.authService.verifyEmail(dto);
  }

  // RESEND OTP
  @Post("resend-otp")
  resendOtp(
    @Body()
    dto: {
      email: string;
    },
  ) {
    if (!dto.email) {
      throw new BadRequestException(
        "Email is required",
      );
    }

    return this.authService.resendOtp(dto);
  }

  // NORMAL LOGIN
  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  // GOOGLE LOGIN
  @Post("google")
  googleLogin(@Body() dto: GoogleAuthDto) {
    return this.authService.googleLogin(dto);
  }

  // CURRENT USER
  @Get("me")
  @UseGuards(JwtGuard)
  me(@Req() req: any) {
    return this.authService.me(req.user.id);
  }

  // UPDATE PROFILE
  @Patch("profile")
  @UseGuards(JwtGuard)
  @UseInterceptors(
    FileInterceptor("avatar", {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
      fileFilter: (_req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
          return callback(
            new BadRequestException(
              "Only image files are allowed",
            ),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  updateProfile(
    @Req() req: any,
    @Body() dto: UpdateProfileDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.authService.updateProfile(
      req.user.id,
      dto,
      file,
    );
  }
}
