import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signAccessToken(payload) {
  // Cambiamos env.jwtAccessSecret por el texto plano
  return jwt.sign(payload, "medisync_jwt_secret_2026", { expiresIn: "15m" });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: "7d" });
}

export function verifyAccessToken(token) {
  // Cambiamos env.jwtAccessSecret por el texto plano para que coincida
  return jwt.verify(token, "medisync_jwt_secret_2026");
}
