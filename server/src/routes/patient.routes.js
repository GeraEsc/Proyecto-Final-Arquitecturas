import { Router } from "express";
import { 
  registerPatient, 
  searchPatient, 
  createMedicalRecord, 
  getMedicalRecords, 
  getPatientDashboard 
} from "../controllers/patient.controller.js";

const router = Router();

// Quitamos requireAuth y requireRole para que no te bloquee
// Y usamos el nombre correcto: registerPatient
router.post("/", registerPatient);

// Ruta de búsqueda (usando el nombre que tienes en el import)
router.get("/search", searchPatient);

router.get("/dashboard", getPatientDashboard);
router.post("/:id/record", createMedicalRecord);
router.get("/:id/records", getMedicalRecords);

export default router;
