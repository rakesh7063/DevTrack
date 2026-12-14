import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Session, User } from "../models/index.js";
import { HttpError } from "../utils/http.js";
export const cookieName = "devtrack_session";
const duration = 8 * 60 * 60 * 1000;
const dummyHash = bcrypt.hash("unused-password-placeholder", 12);
export const cookieOptions = (config) => ({
  httpOnly: true,
  secure: config.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1",
});
export async function register(input) {
  const { password, requestedRole, ...profile } = input;
  return User.create({
    ...profile,
    requestedRole: requestedRole === "employee" ? null : requestedRole,
    passwordHash: await bcrypt.hash(password, 12),
  });
}
export async function login({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  const valid = await bcrypt.compare(
    password,
    user?.passwordHash ?? (await dummyHash),
  );
  if (!user || !valid) throw new HttpError(401, "Invalid email or password");
  return user;
}
export async function startSession(user, req, res, config) {
  const session = await Session.create({
    user: user.id,
    expiresAt: new Date(Date.now() + duration),
  });
  if (req.cookies[cookieName]) {
    const previous = readToken(req.cookies[cookieName], config);
    if (previous)
      await Session.deleteOne({ _id: previous.jti, user: previous.sub });
  }
  const token = jwt.sign({}, config.JWT_SECRET, {
    algorithm: "HS256",
    issuer: "devtrack",
    subject: user.id,
    jwtid: session.id,
    expiresIn: duration / 1000,
  });
  res.cookie(cookieName, token, { ...cookieOptions(config), maxAge: duration });
}
function readToken(token, config) {
  try {
    return jwt.verify(token, config.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "devtrack",
    });
  } catch {
    return null;
  }
}
export function authenticate(config) {
  return async (req, res, next) => {
    const token = readToken(req.cookies[cookieName], config);
    if (!token) throw new HttpError(401, "Sign in to continue");
    const session = await Session.findOne({
      _id: token.jti,
      user: token.sub,
      expiresAt: { $gt: new Date() },
    }).populate("user");
    if (!session?.user) throw new HttpError(401, "Sign in to continue");
    req.sessionId = session.id;
    req.user = session.user;
    next();
  };
}
export async function logout(req, res, config) {
  const token = readToken(req.cookies[cookieName], config);
  if (token) await Session.deleteOne({ _id: token.jti, user: token.sub });
  res.clearCookie(cookieName, cookieOptions(config));
}
