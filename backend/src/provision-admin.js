import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { readConfig } from "./config/env.js";
import { User } from "./models/index.js";
import { register } from "./validators/index.js";

const { name, email, password } = register.parse({
  name: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});
const config = readConfig();
await mongoose.connect(config.MONGODB_URI);
try {
  await User.init();
  if (await User.exists({ email })) {
    throw new Error(
      "An account already uses ADMIN_EMAIL. Choose a new email for provisioning.",
    );
  }
  await User.create({
    name,
    email,
    role: "admin",
    passwordHash: await bcrypt.hash(password, 12),
  });
  console.log("Administrator account created.");
} finally {
  await mongoose.disconnect();
}
