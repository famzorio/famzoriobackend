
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
  app.use(express.urlencoded({
    limit: "15mb",
    extended: true,
  }));

  // Required when deployed behind a reverse proxy, such as Render.
  app.getHttpAdapter().getInstance().set("trust proxy", 1);

  // Serve uploaded images.
  app.use(
    "/uploads",
    express.static(join(process.cwd(), "uploads")),
  );

  app.enableCors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    credentials: true,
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
    process.env.PORT || process.env.INTERNAL_PORT || 5000
  );

  await app.listen(port, "0.0.0.0");

  console.log(
    `Famzora API running at http://localhost:${port}/api`
  );
}

bootstrap();
