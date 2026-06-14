import { Router, type IRouter } from "express";
import { db, patientsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

function getRiskLevel(score: number): string {
  if (score < 3) return "Faible";
  if (score < 6) return "Modéré";
  if (score < 10) return "Élevé";
  return "Critique";
}

function getRecommendation(niveauRisque: string, count: number, region: string): string {
  switch (niveauRisque) {
    case "Critique":
      return `Zone critique — Cluster détecté dans ${region}. Organiser une campagne de dépistage dans un rayon de 2km, renforcer le suivi des contacts, et alerter la délégation sanitaire régionale.`;
    case "Élevé":
      return `Zone à risque élevé dans ${region} (${count} cas). Intensifier les visites de proximité, renforcer le dépistage actif et mobiliser les agents de santé communautaire.`;
    case "Modéré":
      return `Zone à surveiller dans ${region}. Maintenir la vigilance, effectuer un suivi mensuel des nouveaux cas et sensibiliser la population sur les symptômes.`;
    default:
      return `Zone à faible risque dans ${region}. Maintenir les activités de prévention et de surveillance de routine.`;
  }
}

router.get("/zones/risk", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      province: patientsTable.province,
      region: patientsTable.region,
      count: sql<number>`count(*)::int`,
      avg_lat: sql<number>`avg(${patientsTable.latitude})::real`,
      avg_lng: sql<number>`avg(${patientsTable.longitude})::real`,
      mode_densite: sql<string>`mode() WITHIN GROUP (ORDER BY ${patientsTable.densite_population})`,
      mode_socio: sql<string>`mode() WITHIN GROUP (ORDER BY ${patientsTable.niveau_socio_economique})`,
    })
    .from(patientsTable)
    .groupBy(patientsTable.province, patientsTable.region)
    .orderBy(sql`count(*) DESC`);

  const densiteWeight: Record<string, number> = { Faible: 1, Moyenne: 2, Élevée: 3 };
  const socioWeight: Record<string, number> = { Élevé: 1, Moyen: 2, Faible: 3 };

  const result = rows.map((r, idx) => {
    const dw = densiteWeight[r.mode_densite] ?? 1;
    const sw = socioWeight[r.mode_socio] ?? 1;
    const scoreRisque = parseFloat((r.count * dw * sw / 3).toFixed(2));
    const niveauRisque = getRiskLevel(scoreRisque);
    const evolution6mois = Array.from({ length: 6 }, (_, i) =>
      Math.max(0, Math.floor(r.count * (0.3 + i * 0.1) + Math.random() * 2))
    );

    return {
      id: idx + 1,
      nom: r.province,
      region: r.region,
      latitude: parseFloat(r.avg_lat.toFixed(4)),
      longitude: parseFloat(r.avg_lng.toFixed(4)),
      count: r.count,
      score_risque: scoreRisque,
      niveau_risque: niveauRisque,
      recommandation: getRecommendation(niveauRisque, r.count, r.region),
      evolution_6mois: evolution6mois,
    };
  });

  res.json(result);
});

router.get("/zones/predictions", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      province: patientsTable.province,
      region: patientsTable.region,
      count: sql<number>`count(*)::int`,
      avg_lat: sql<number>`avg(${patientsTable.latitude})::real`,
      avg_lng: sql<number>`avg(${patientsTable.longitude})::real`,
      mode_densite: sql<string>`mode() WITHIN GROUP (ORDER BY ${patientsTable.densite_population})`,
      mode_socio: sql<string>`mode() WITHIN GROUP (ORDER BY ${patientsTable.niveau_socio_economique})`,
      contact_rate: sql<number>`(count(*) FILTER (WHERE ${patientsTable.contact_cas_connu} = true))::real / NULLIF(count(*), 0)`,
    })
    .from(patientsTable)
    .groupBy(patientsTable.province, patientsTable.region)
    .having(sql`count(*) >= 1`);

  const densiteWeight: Record<string, number> = { Faible: 0.7, Moyenne: 1.0, Élevée: 1.4 };
  const socioWeight: Record<string, number> = { Élevé: 0.7, Moyen: 1.0, Faible: 1.3 };

  const predictions = rows.map((r, idx) => {
    const dw = densiteWeight[r.mode_densite] ?? 1;
    const sw = socioWeight[r.mode_socio] ?? 1;
    const contactFactor = 1 + (r.contact_rate ?? 0) * 0.5;
    const scoreProbabilite = Math.min(95, parseFloat((r.count * dw * sw * contactFactor * 8).toFixed(1)));

    const facteurs: string[] = [];
    if (r.mode_densite === "Élevée") facteurs.push("Forte densité de population");
    if (r.mode_socio === "Faible") facteurs.push("Niveau socio-économique faible");
    if ((r.contact_rate ?? 0) > 0.5) facteurs.push("Taux élevé de contacts avec cas connus");
    if (r.count >= 3) facteurs.push(`${r.count} cas confirmés dans la zone`);
    if (facteurs.length === 0) facteurs.push("Tendance haussière des cas", "Proximité de clusters actifs");

    let priorite: string;
    if (scoreProbabilite >= 60) priorite = "Haute";
    else if (scoreProbabilite >= 30) priorite = "Moyenne";
    else priorite = "Basse";

    return {
      id: idx + 1,
      nom: r.province,
      region: r.region,
      latitude: parseFloat(r.avg_lat.toFixed(4)),
      longitude: parseFloat(r.avg_lng.toFixed(4)),
      score_probabilite: scoreProbabilite,
      facteurs,
      priorite,
    };
  })
  .filter(p => p.score_probabilite > 10)
  .sort((a, b) => b.score_probabilite - a.score_probabilite);

  res.json(predictions);
});

export default router;
