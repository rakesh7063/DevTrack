import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import swagger from "swagger-ui-express";
import { api } from "./routes/api.js";
import { errors } from "./middleware/http.js";
import { HttpError } from "./utils/http.js";
import { openapi } from "./config/openapi.js";

export function createApp(config) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.APP_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "32kb" }));
  app.use(cookieParser());
  app.get("/openapi.json", (req, res) => res.json(openapi));
  app.use("/docs", swagger.serve, swagger.setup(openapi));
  app.use(
    "/api/v1",
    (req, res, next) => {
      const origin = req.get("origin");
      if (
        !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        origin &&
        origin !== config.APP_ORIGIN
      ) {
        return next(new HttpError(403, "Origin is not allowed"));
      }
      res.set("Cache-Control", "no-store");
      next();
    },
    api(config),
  );
  app.use((req, res, next) => next(new HttpError(404, "Route not found")));
  app.use(errors);
  return app;
}
