
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

import * as express from "express";
import { join } from "path";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });

  // Increase JSON and URL-encoded request limits.
  app.use(express.json({ limit: "15mb" }));
  app.use(
    express.urlencoded({
      limit: "15mb",
      extended: true,
    }),
  );

  // Trust reverse proxy.
  app.getHttpAdapter().getInstance().set("trust proxy", 1);

  // Serve uploaded images.
  app.use(
    "/uploads",
    express.static(join(process.cwd(), "uploads")),
  );

  // CORS configuration.
  app.enableCors({
    origin: [
      "https://famzorio.com",
       "https://www.famzorio.com",
      // Add your frontend Vercel domain here:
      // "https://your-frontend.vercel.app",
    ],
    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
    credentials: true,
    optionsSuccessStatus: 204,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix("api");

  const port = Number(
    process.env.PORT || process.env.INTERNAL_PORT || 5000,
  );

  await app.listen(port, "0.0.0.0");

  console.log(
    `Famzora API running at http://localhost:${port}/api`,
  );
}

bootstrap();
