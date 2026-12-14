import { z } from "zod";
export const readConfig = (env = process.env) =>
  z
    .object({
      NODE_ENV: z.string().default("development"),
      MONGODB_URI: z.string().min(1),
      JWT_SECRET: z.string().min(32),
      APP_ORIGIN: z.url().default("http://localhost:5173"),
      PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    })
    .parse(env);
