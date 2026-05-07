import { prisma } from "../config/prisma.js";

export async function registerPatient(req, res, next) {
  try {
    const { fullName, email, phone, bloodType, password } = req.body;
    if (!fullName || !email || !phone || !password)
      return res.status(400).json({ message: "Campos obligatorios: fullName, email, phone, password" });

    const existe = await prisma.user.findUnique({ where: { email } });
    if (existe) return res.status(409).json({ message: "El correo ya esta registrado" });

    const bcrypt = await import("bcryptjs");
    const passwordHash = await bcrypt.default.hash(password, 10);

    // Quitamos la generación del folio aquí si no existe en la DB
    const user = await prisma.user.create({
      data: {
        fullName, 
        email, 
        passwordHash, 
        role: "PATIENT",
        patient: { 
          create: { 
            phone, 
            bloodType: bloodType || null 
            // BORRAMOS folio: folio
          } 
        },
      },
      include: { patient: true },
    });

    return res.status(201).json({
      message: "Paciente registrado correctamente",
      paciente: { 
        id: user.patient.id, 
        fullName: user.fullName, 
        email: user.email, 
        phone: user.patient.phone 
      },
    });
  } catch (error) { return next(error); }
}

export async function searchPatient(req, res, next) {
  try {
    const { nombre, folio, email } = req.query;
    if (!nombre && !folio && !email)
      return res.status(400).json({ message: "Proporciona al menos un criterio: nombre, folio o email" });
    let pacientes = [];
    if (folio) {
      const p = await prisma.patient.findUnique({ where: { folio: folio.toUpperCase() }, include: { user: { select: { fullName: true, email: true } } } });
      if (p) pacientes = [p];
    } else if (email) {
      const u = await prisma.user.findUnique({ where: { email }, include: { patient: true } });
      if (u && u.patient) pacientes = [{ ...u.patient, user: { fullName: u.fullName, email: u.email } }];
    } else if (nombre) {
      // ... dentro de else if (nombre)
const users = await prisma.user.findMany({ 
  where: { 
    fullName: { 
      contains: nombre 
    }, 
    role: "PATIENT" 
  }, 
  include: { patient: true } 
});
pacientes = users.map(u => ({ ...u.patient, user: { fullName: u.fullName, email: u.email } }));
}
    if (pacientes.length === 0)
      return res.json({ resultados: [], sugerencia: "No se encontraron pacientes. Registrar uno nuevo?", registrarUrl: "/api/patient" });
    return res.json({ resultados: pacientes });
  } catch (error) { return next(error); }
}

export async function createMedicalRecord(req, res, next) {
  try {
    const { id: patientId } = req.params;
    const { title, details } = req.body;
    if (!title || !details)
      return res.status(400).json({ message: "Campos obligatorios: title, details" });
    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) return res.status(404).json({ message: "Paciente no encontrado" });
    const record = await prisma.medicalRecord.create({ data: { patientId, title, details } });
    return res.status(201).json({ message: "Nota registrada en el expediente", record });
  } catch (error) { return next(error); }
}

export async function getMedicalRecords(req, res, next) {
  try {
    const { id: patientId } = req.params;
    const records = await prisma.medicalRecord.findMany({ where: { patientId }, orderBy: { createdAt: "desc" } });
    return res.json({ records });
  } catch (error) { return next(error); }
}

export async function getPatientDashboard(req, res, next) {
  try {
    const userId = req.user.sub;
    const patient = await prisma.patient.findUnique({
      where: { userId },
      include: { appointments: { where: { status: { in: ["PENDING", "CONFIRMED"] } }, orderBy: { startsAt: "asc" }, take: 1, include: { doctor: { include: { user: true } } } } },
    });
    if (!patient) return res.status(404).json({ message: "Paciente no encontrado" });
    const next = patient.appointments[0];
    return res.json({ nextAppointment: next ? { doctor: next.doctor.user.fullName, date: next.startsAt, location: next.doctor.location, status: next.status } : null });
  } catch (error) { return next(error); }
}
