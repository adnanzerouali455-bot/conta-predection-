import { pgTable, text, serial, timestamp, integer, real, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const patientsTable = pgTable("patients", {
  id: serial("id").primaryKey(),
  identifiant: text("identifiant").notNull().unique(),
  age: integer("age").notNull(),
  sexe: text("sexe").notNull(),
  date_diagnostic: text("date_diagnostic").notNull(),
  type_tb: text("type_tb").notNull(),
  statut_traitement: text("statut_traitement").notNull(),
  region: text("region").notNull(),
  province: text("province").notNull(),
  commune: text("commune"),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  niveau_socio_economique: text("niveau_socio_economique").notNull(),
  densite_population: text("densite_population").notNull(),
  contact_cas_connu: boolean("contact_cas_connu").notNull(),
  centre_sante: text("centre_sante").notNull(),
  notes_medicales: text("notes_medicales"),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPatientSchema = createInsertSchema(patientsTable).omit({ id: true, created_at: true });
export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patientsTable.$inferSelect;
