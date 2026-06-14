import { useGetZonePredictions } from "@workspace/api-client-react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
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

export function Predictions() {
  const { data: predictions = [] } = useGetZonePredictions();

  return (
    <div className="flex flex-col h-full gap-4">
      <div>
        <h1 className="text-3xl font-bold text-primary">Prédictions IA</h1>
        <p className="text-muted-foreground">Zones à haut risque d'émergence basées sur les modèles prédictifs.</p>
      </div>

      <div className="flex-1 min-h-0 bg-card rounded-lg border overflow-hidden relative shadow-sm">
        <MapContainer center={[31.79, -7.09]} zoom={6} className="h-full w-full z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
          
          {predictions.map((pred) => (
            <CircleMarker
              key={pred.id}
              center={[pred.latitude, pred.longitude]}
              radius={30}
              pathOptions={{
                color: "#9333ea",
                fillColor: "#9333ea",
                fillOpacity: 0.2,
                dashArray: "5, 10"
              }}
            >
              <Popup>
                <div className="font-sans">
                  <h3 className="font-bold text-sm text-purple-700">{pred.nom}</h3>
                  <p className="text-xs text-muted-foreground">{pred.region}</p>
                  <div className="mt-2">
                    <p className="text-sm font-medium">Probabilité: {pred.score_probabilite}%</p>
                    <p className="text-xs mt-1">Facteurs de risque:</p>
                    <ul className="text-xs list-disc pl-4 text-muted-foreground">
                      {pred.facteurs.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
