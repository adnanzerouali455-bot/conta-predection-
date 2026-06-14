import { useListPatients, useGetZoneRisks } from "@workspace/api-client-react";
import { MapContainer, TileLayer, CircleMarker, Popup, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

function getRiskColor(niveau: string) {
  switch (niveau) {
    case "Faible": return "#22c55e";
    case "Modéré": return "#eab308";
    case "Élevé": return "#f97316";
    case "Critique": return "#ef4444";
    default: return "#3b82f6";
  }
}

export function Carte() {
  const { data: patients = [] } = useListPatients();
  const { data: zones = [] } = useGetZoneRisks();

  return (
    <div className="flex flex-col h-full gap-4">
      <div>
        <h1 className="text-3xl font-bold text-primary">Carte Épidémiologique</h1>
        <p className="text-muted-foreground">Visualisation des cas de tuberculose et zones à risque.</p>
      </div>

      <div className="flex-1 min-h-0 bg-card rounded-lg border overflow-hidden relative shadow-sm">
        <MapContainer center={[31.79, -7.09]} zoom={6} className="h-full w-full z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
          
          {zones.map((zone) => (
            <CircleMarker
              key={zone.id}
              center={[zone.latitude, zone.longitude]}
              radius={Math.max(10, Math.min(40, zone.count * 2))}
              pathOptions={{
                color: getRiskColor(zone.niveau_risque),
                fillColor: getRiskColor(zone.niveau_risque),
                fillOpacity: 0.4,
              }}
            >
              <Popup>
                <div className="font-sans">
                  <h3 className="font-bold text-sm">{zone.nom}</h3>
                  <p className="text-xs text-muted-foreground">{zone.region}</p>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm">Cas: <strong>{zone.count}</strong></p>
                    <p className="text-sm">Niveau: <strong style={{ color: getRiskColor(zone.niveau_risque) }}>{zone.niveau_risque}</strong></p>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
          
          {patients.map((patient) => (
            <Marker key={patient.id} position={[patient.latitude, patient.longitude]}>
              <Popup>
                <div className="font-sans">
                  <p className="font-bold text-xs">{patient.identifiant}</p>
                  <p className="text-xs text-muted-foreground">{patient.type_tb}</p>
                  <p className="text-xs">{patient.statut_traitement}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
