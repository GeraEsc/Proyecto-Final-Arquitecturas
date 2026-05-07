import { prisma } from "../config/prisma.js";

export async function createAppointment(req, res, next) {
  try {
    const { doctorId, patientId, startsAt, notes } = req.body;
    if (!doctorId || !patientId || !startsAt)
      return res.status(400).json({ message: "Campos obligatorios: doctorId, patientId, startsAt" });
    
    const inicio = new Date(startsAt);

    // Eliminamos el cálculo de "fin" porque endsAt no existe en la DB
    const conflicto = await prisma.appointment.findFirst({
      where: { 
        doctorId, 
        status: { in: ["PENDING", "CONFIRMED"] }, 
        startsAt: inicio // Validación simple por hora de inicio
      },
    });

    if (conflicto) return res.status(409).json({ message: "El médico ya tiene una cita a esa hora.", code: "SLOT_TAKEN" });

    const [doctor, patient] = await Promise.all([
      prisma.doctor.findUnique({ where: { id: doctorId }, include: { user: true } }),
      prisma.patient.findUnique({ where: { id: patientId }, include: { user: true } }),
    ]);

    if (!doctor) return res.status(404).json({ message: "Medico no encontrado" });
    if (!patient) return res.status(404).json({ message: "Paciente no encontrado" });

    const cita = await prisma.appointment.create({
      data: { 
        doctorId, 
        patientId, 
        startsAt: inicio, 
        // QUITAMOS endsAt DE AQUÍ
        notes: notes || null, 
        status: "CONFIRMED" 
      },
      include: { 
        doctor: { include: { user: { select: { fullName: true } } } }, 
        patient: { include: { user: { select: { fullName: true, email: true } } } } 
      },
    });

    return res.status(201).json({
      message: "Cita agendada correctamente",
      cita: { 
        id: cita.id, 
        doctor: cita.doctor.user.fullName, 
        paciente: cita.patient.user.fullName, 
        emailPaciente: cita.patient.user.email, 
        startsAt: cita.startsAt, 
        status: cita.status 
      }
    });
  } catch (error) { return next(error); }
}

export async function getDoctorAgendaByDay(req, res, next) {
  try {
    const { doctorId } = req.params;
    const { fecha } = req.query;
    if (!fecha) return res.status(400).json({ message: "Parametro requerido: fecha (YYYY-MM-DD)" });
    const inicio = new Date(fecha + "T00:00:00.000Z");
    const fin = new Date(fecha + "T23:59:59.999Z");
    const citas = await prisma.appointment.findMany({
      where: { doctorId, startsAt: { gte: inicio, lte: fin }, status: { not: "CANCELLED" } },
      include: { patient: { include: { user: { select: { fullName: true } } } } },
      orderBy: { startsAt: "asc" },
    });
    const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, include: { user: { select: { fullName: true } } } });
    return res.json({
      doctor: doctor?.user.fullName || "Medico no encontrado",
      fecha, totalCitas: citas.length,
      citas: citas.map(c => ({ id: c.id, startsAt: c.startsAt, endsAt: c.endsAt, paciente: c.patient.user.fullName, status: c.status, notes: c.notes })),
    });
  } catch (error) { return next(error); }
}

export async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;
    const { cancelReason } = req.body;
    const cita = await prisma.appointment.findUnique({ where: { id } });
    if (!cita) return res.status(404).json({ message: "Cita no encontrada" });
    await prisma.appointment.update({
      where: { id },
      data: { status: "CANCELLED", notes: cancelReason ? `Cancelada: ${cancelReason}` : "Cancelada por recepcion" },
    });
    return res.json({ message: "Cita cancelada exitosamente", id });
  } catch (error) { return next(error); }
}

export async function getMyDoctorAgenda(req, res, next) {
  try {
    const userId = req.user.sub;
    const doctor = await prisma.doctor.findUnique({ where: { userId } });
    if (!doctor) return res.status(404).json({ message: "Medico no enconwtrado" });
    const hoy = new Date();
    hoy.setHours(0,0,0,0);
    const citas = await prisma.appointment.findMany({
      where: { doctorId: doctor.id, startsAt: { gte: hoy }, status: { not: "CANCELLED" } },
      include: { patient: { include: { user: { select: { fullName: true } } } } },
      orderBy: { startsAt: "asc" },
    });
    return res.json({
      medico: req.user.fullName,
      proximasCitas: citas.map(c => ({ id: c.id, paciente: c.patient.user.fullName, hora: c.statrsAt, status: c.status })),
    });
  } catch (error) { return next(error); }
}
