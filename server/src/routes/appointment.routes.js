import { Router } from "express";
import {
  createAppointment,
  getDoctorAgendaByDay,
  cancelAppointment,
  getMyDoctorAgenda
} from "../controllers/appointment.controller.js";

const router = Router();

// Rutas abiertas para las pruebas del MVP
router.post("/", createAppointment);
router.get('/doctor/:doctorId', getDoctorAgendaByDay);
router.get("/my-agenda", getMyDoctorAgenda);
router.delete("/:id", cancelAppointment);

export default router;
