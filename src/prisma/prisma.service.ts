
import "dotenv/config";

import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";

import { readFileSync } from "fs";
import { join } from "path";

import { PrismaClient } from "../../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error("DATABASE_URL is not defined");
    }

    // Parse Supabase direct connection URL
    const databaseUrl = new URL(connectionString);

    // SSL is configured separately below.
    // Avoid node-postgres overriding the SSL object.
    databaseUrl.searchParams.delete("sslmode");
    databaseUrl.searchParams.delete("sslrootcert");
    databaseUrl.searchParams.delete("sslcert");
    databaseUrl.searchParams.delete("sslkey");

    // Load Supabase root CA certificate
    const caPath = join(
      process.cwd(),
      "certs",
      "prod-ca-2021.crt",
    );

    let caCertificate: string;

    try {
      caCertificate = readFileSync(caPath, "utf8");
    } catch {
      throw new Error(
        `Supabase CA certificate not found: ${caPath}`,
      );
    }

    // Configure secure PostgreSQL connection
    const adapter = new PrismaPg({
      connectionString: databaseUrl.toString(),

      ssl: {
        ca: caCertificate,
        rejectUnauthorized: true,
      },
    });

    super({
      adapter,
    });
  }

  async onModuleInit() {
    await this.$connect();

    console.log(
      "Successfully connected to Supabase PostgreSQL using verified SSL",
    );
  }

  async onModuleDestroy() {
    await this.$disconnect();

    console.log("Prisma disconnected");
  }
}
