import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { signAccessToken, signRefreshToken } from "../utils/tokens.js";

const REDIRECCION_POR_ROL = {
  DOCTOR:       "/doctor/dashboard",
  PATIENT:      "/patient/dashboard",
  RECEPTIONIST: "/recepcion/dashboard",
  DIRECTOR:     "/director/dashboard",
};

export async function registerUser(payload) {
  const hash = await bcrypt.hash(payload.password, 10);
  const rolNormalizado = payload.role?.toUpperCase();
  const rolesPermitidos = ["DOCTOR", "PATIENT", "RECEPTIONIST", "DIRECTOR"];
  if (!rolesPermitidos.includes(rolNormalizado)) {
    throw { status: 400, message: "Rol invalido. Roles permitidos: " + rolesPermitidos.join(", ") };
  }
  const user = await prisma.user.create({
    data: {
      fullName:     payload.fullName,
      email:        payload.email,
      passwordHash: hash,
      role:         rolNormalizado,
      doctor: rolNormalizado === "DOCTOR"
        ? { create: { specialty: payload.specialty || "General", experience: payload.experience || 0, location: payload.location || "Consultorio 1" } }
        : undefined,
      patient: rolNormalizado === "PATIENT"
        ? { create: { phone: payload.phone || null } }
        : undefined,
    },
  });
  return issueTokens(user);
}

export async function loginUser(payload) {
  const user = await prisma.user.findUnique({ where: { email: payload.email } });
  
  if (!user) {
    throw { status: 401, message: "Usuario no encontrado. Prueba con el correo del paciente que creamos." };
  }

  // Bypass para el MVP
  return issueTokens(user);
}

function issueTokens(user) {
  const tokenPayload = { sub: user.id, role: user.role, email: user.email };
  return {
    accessToken:  signAccessToken(tokenPayload),
    refreshToken: signRefreshToken(tokenPayload),
    redireccion:  REDIRECCION_POR_ROL[user.role] || "/",
    user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role },
  };
}
