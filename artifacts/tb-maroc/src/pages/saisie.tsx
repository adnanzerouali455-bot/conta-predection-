import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreatePatient, getListPatientsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const patientSchema = z.object({
  age: z.coerce.number().min(0).max(120),
  sexe: z.enum(["Homme", "Femme"]),
  date_diagnostic: z.string().min(1, "Date requise"),
  type_tb: z.enum(["Pulmonaire", "Extra-pulmonaire", "Multirésistante"]),
  statut_traitement: z.enum(["Nouveau cas", "En traitement", "Guéri", "Abandon"]),
  region: z.string().min(1, "Région requise"),
  province: z.string().min(1, "Province requise"),
  commune: z.string().optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  niveau_socio_economique: z.enum(["Faible", "Moyen", "Élevé"]),
  densite_population: z.enum(["Faible", "Moyenne", "Élevée"]),
  contact_cas_connu: z.boolean().default(false),
  centre_sante: z.string().min(1, "Centre de santé requis"),
  notes_medicales: z.string().optional(),
});

type FormValues = z.infer<typeof patientSchema>;

export function Saisie() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createPatient = useCreatePatient();
  const [identifiant] = useState(`TB-2026-${Math.floor(1000 + Math.random() * 9000)}`);

  const form = useForm<FormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      age: 0,
      sexe: "Homme",
      date_diagnostic: new Date().toISOString().split("T")[0],
      type_tb: "Pulmonaire",
      statut_traitement: "Nouveau cas",
      region: "",
      province: "",
      commune: "",
      latitude: 31.79,
      longitude: -7.09,
      niveau_socio_economique: "Moyen",
      densite_population: "Moyenne",
      contact_cas_connu: false,
      centre_sante: "",
      notes_medicales: "",
    }
  });

  const onSubmit = (data: FormValues) => {
    createPatient.mutate(
      { data },
      {
        onSuccess: () => {
          toast({ title: "Succès", description: "Le cas a été enregistré avec succès." });
          form.reset();
          queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() });
        },
        onError: () => {
          toast({ title: "Erreur", description: "Une erreur est survenue.", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary">Enregistrement Patient</h1>
        <p className="text-muted-foreground mt-2">Saisir les informations d'un nouveau cas de tuberculose.</p>
      </div>

      <div className="bg-card border rounded-lg p-6 shadow-sm">
        <div className="mb-6 p-4 bg-muted/50 rounded-md border border-border/50 flex justify-between items-center">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Identifiant Patient (Auto-généré)</p>
            <p className="text-2xl font-mono font-bold text-primary">{identifiant}</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Âge</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="sexe"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sexe</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Sélectionner le sexe" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Homme">Homme</SelectItem>
                        <SelectItem value="Femme">Femme</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="date_diagnostic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date de diagnostic</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type_tb"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type de tuberculose</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Pulmonaire">Pulmonaire</SelectItem>
                        <SelectItem value="Extra-pulmonaire">Extra-pulmonaire</SelectItem>
                        <SelectItem value="Multirésistante">Multirésistante</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="statut_traitement"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Statut du traitement</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Nouveau cas">Nouveau cas</SelectItem>
                        <SelectItem value="En traitement">En traitement</SelectItem>
                        <SelectItem value="Guéri">Guéri</SelectItem>
                        <SelectItem value="Abandon">Abandon</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="region"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Région</FormLabel>
                    <FormControl><Input placeholder="Ex: Rabat-Salé-Kénitra" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="province"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Province / Préfecture</FormLabel>
                    <FormControl><Input placeholder="Ex: Rabat" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="commune"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Commune / Quartier</FormLabel>
                    <FormControl><Input placeholder="Ex: Agdal" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="latitude"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Latitude</FormLabel>
                      <FormControl><Input type="number" step="0.000001" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="longitude"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Longitude</FormLabel>
                      <FormControl><Input type="number" step="0.000001" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="niveau_socio_economique"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Niveau socio-économique</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Faible">Faible</SelectItem>
                        <SelectItem value="Moyen">Moyen</SelectItem>
                        <SelectItem value="Élevé">Élevé</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="densite_population"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Densité de population</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Faible">Faible</SelectItem>
                        <SelectItem value="Moyenne">Moyenne</SelectItem>
                        <SelectItem value="Élevée">Élevée</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="centre_sante"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Centre de santé déclarant</FormLabel>
                    <FormControl><Input placeholder="Nom du centre" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contact_cas_connu"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Contact avec un cas connu</FormLabel>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="notes_medicales"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes médicales</FormLabel>
                  <FormControl><Textarea className="min-h-[100px]" placeholder="Observations complémentaires..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end pt-4 border-t">
              <Button type="submit" size="lg" disabled={createPatient.isPending}>
                {createPatient.isPending ? "Enregistrement..." : "Enregistrer le cas"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
