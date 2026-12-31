import { TraditionCategory } from "../../../generated/prisma/client";

export class UpdateTraditionDto {
  category?: TraditionCategory;

  title?: string;

  description?: string | null;

  content?: string | null;

  origin?: string | null;

  language?: string | null;

  occasion?: string | null;

  imageUrl?: string | null;

  audioUrl?: string | null;

  tags?: string[];
}