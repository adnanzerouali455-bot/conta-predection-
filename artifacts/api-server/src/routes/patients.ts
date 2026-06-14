import { Router, type IRouter } from "express";
import { db, patientsTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import {
  ListPatientsQueryParams,
  CreatePatientBody,
  GetPatientParams,
  UpdatePatientParams,
  UpdatePatientBody,
  DeletePatientParams,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function generateIdentifiant(id: number): string {
  const year = new Date().getFullYear();
  return `TB-${year}-${String(id).padStart(4, "0")}`;
}

router.get("/patients", async (req, res): Promise<void> => {
  const parsed = ListPatientsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { region, statut, type_tb, date_from, date_to } = parsed.data;

  const conditions = [];
  if (region) conditions.push(eq(patientsTable.region, region));
  if (statut) conditions.push(eq(patientsTable.statut_traitement, statut));
  if (type_tb) conditions.push(eq(patientsTable.type_tb, type_tb));
  if (date_from) conditions.push(gte(patientsTable.date_diagnostic, date_from));
  if (date_to) conditions.push(lte(patientsTable.date_diagnostic, date_to));

  const patients = await db
    .select()
    .from(patientsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(patientsTable.created_at);

  res.json(patients);
});

router.post("/patients", async (req, res): Promise<void> => {
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable);
  const nextId = (countResult[0]?.count ?? 0) + 1;
  const identifiant = generateIdentifiant(nextId);

  const [patient] = await db
    .insert(patientsTable)
    .values({ ...parsed.data, identifiant })
    .returning();

  req.log.info({ patientId: patient.id }, "New patient case registered");
  res.status(201).json(patient);
});

router.get("/patients/export/csv", async (_req, res): Promise<void> => {
  const patients = await db.select().from(patientsTable).orderBy(patientsTable.created_at);

  const headers = [
    "identifiant", "age", "sexe", "date_diagnostic", "type_tb",
    "statut_traitement", "region", "province", "commune", "latitude", "longitude",
    "niveau_socio_economique", "densite_population", "contact_cas_connu",
    "centre_sante", "notes_medicales", "created_at"
  ];

  const rows = patients.map(p => [
    p.identifiant, p.age, p.sexe, p.date_diagnostic, p.type_tb,
    p.statut_traitement, p.region, p.province, p.commune ?? "",
    p.latitude, p.longitude, p.niveau_socio_economique, p.densite_population,
    p.contact_cas_connu ? "Oui" : "Non", p.centre_sante,
    (p.notes_medicales ?? "").replace(/,/g, ";").replace(/\n/g, " "),
    p.created_at.toISOString()
  ].join(","));

  const csv = [headers.join(","), ...rows].join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=patients_tb_maroc.csv");
  res.send(csv);
});

router.get("/patients/:id", async (req, res): Promise<void> => {
  const params = GetPatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, params.data.id));

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json(patient);
});

router.patch("/patients/:id", async (req, res): Promise<void> => {
  const params = UpdatePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePatientBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [patient] = await db
    .update(patientsTable)
    .set(parsed.data)
    .where(eq(patientsTable.id, params.data.id))
    .returning();

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.json(patient);
});

router.delete("/patients/:id", async (req, res): Promise<void> => {
  const params = DeletePatientParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [patient] = await db
    .delete(patientsTable)
    .where(eq(patientsTable.id, params.data.id))
    .returning();

  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
