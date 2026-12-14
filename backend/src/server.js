import mongoose from "mongoose";
import { createApp } from "./app.js";
import { readConfig } from "./config/env.js";
import { Activity, Comment, Issue, Session, User } from "./models/index.js";

const config = readConfig();
await mongoose.connect(config.MONGODB_URI);
await Promise.all(
  [Activity, Comment, Issue, Session, User].map((model) => model.init()),
);
const server = createApp(config).listen(config.PORT, () =>
  console.log(`DevTrack API listening on port ${config.PORT}`),
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () =>
    server.close(async () => {
      await mongoose.disconnect();
    }),
  );
}
