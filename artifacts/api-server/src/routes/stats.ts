import { Router, type IRouter } from "express";
import { db, patientsTable } from "@workspace/db";
import { sql, eq } from "drizzle-orm";

const router: IRouter = Router();

function getRiskLevel(score: number): string {
  if (score < 3) return "Faible";
  if (score < 6) return "Modéré";
  if (score < 10) return "Élevé";
  return "Critique";
}

router.get("/stats/summary", async (_req, res): Promise<void> => {
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [total] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable);

  const [newThisMonth] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable)
    .where(sql`${patientsTable.created_at} >= ${firstOfMonth}`);

  const [gueris] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable)
    .where(eq(patientsTable.statut_traitement, "Guéri"));

  const [actifs] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable)
    .where(sql`${patientsTable.statut_traitement} IN ('Nouveau cas', 'En traitement')`);

  const [abandons] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable)
    .where(eq(patientsTable.statut_traitement, "Abandon"));

  const [multiresistants] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable)
    .where(eq(patientsTable.type_tb, "Multirésistante"));

  const totalCas = total?.count ?? 0;
  const tauxGuerison = totalCas > 0 ? Math.round(((gueris?.count ?? 0) / totalCas) * 100) : 0;

  res.json({
    total_cas: totalCas,
    nouveaux_cas_mois: newThisMonth?.count ?? 0,
    taux_guerison: tauxGuerison,
    cas_actifs: actifs?.count ?? 0,
    cas_abandons: abandons?.count ?? 0,
    cas_multiresistants: multiresistants?.count ?? 0,
  });
});

router.get("/stats/monthly", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      mois: sql<number>`EXTRACT(MONTH FROM ${patientsTable.created_at})::int`,
      annee: sql<number>`EXTRACT(YEAR FROM ${patientsTable.created_at})::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(patientsTable)
    .groupBy(
      sql`EXTRACT(YEAR FROM ${patientsTable.created_at}), EXTRACT(MONTH FROM ${patientsTable.created_at})`
    )
    .orderBy(
      sql`EXTRACT(YEAR FROM ${patientsTable.created_at}), EXTRACT(MONTH FROM ${patientsTable.created_at})`
    );

  const monthNames = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];

  const result = rows.map(r => ({
    mois: r.mois,
    annee: r.annee,
    count: r.count,
    label: `${monthNames[r.mois - 1]} ${r.annee}`,
  }));

  res.json(result);
});

router.get("/stats/by-region", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      region: patientsTable.region,
      count: sql<number>`count(*)::int`,
      avg_densite: sql<string>`mode() WITHIN GROUP (ORDER BY ${patientsTable.densite_population})`,
      avg_socio: sql<string>`mode() WITHIN GROUP (ORDER BY ${patientsTable.niveau_socio_economique})`,
    })
    .from(patientsTable)
    .groupBy(patientsTable.region)
    .orderBy(sql`count(*) DESC`);

  const densiteWeight: Record<string, number> = { Faible: 1, Moyenne: 2, Élevée: 3 };
  const socioWeight: Record<string, number> = { Élevé: 1, Moyen: 2, Faible: 3 };

  const result = rows.map(r => {
    const dw = densiteWeight[r.avg_densite] ?? 1;
    const sw = socioWeight[r.avg_socio] ?? 1;
    const scoreRisque = parseFloat((r.count * dw * sw / 3).toFixed(2));
    return {
      region: r.region,
      count: r.count,
      score_risque: scoreRisque,
      niveau_risque: getRiskLevel(scoreRisque),
    };
  });

  res.json(result);
});

router.get("/stats/by-type", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      type_tb: patientsTable.type_tb,
      count: sql<number>`count(*)::int`,
    })
    .from(patientsTable)
    .groupBy(patientsTable.type_tb)
    .orderBy(sql`count(*) DESC`);

  const total = rows.reduce((sum, r) => sum + r.count, 0);

  const result = rows.map(r => ({
    type_tb: r.type_tb,
    count: r.count,
    percentage: total > 0 ? parseFloat(((r.count / total) * 100).toFixed(1)) : 0,
  }));

  res.json(result);
});

export default router;
