import { useEffect, useRef } from "react";
import type * as GeoJSON from "geojson";
import * as maplibregl from "maplibre-gl";
import { CARTAGO, SEVERIDAD, type Predio } from "../types";

interface Props {
  predios: Predio[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function MapView({ predios, selectedId, onSelect }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const latest = useRef<GeoJSON.FeatureCollection>({ type: "FeatureCollection", features: [] });
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const m = new maplibregl.Map({
      container: el.current!,
      center: CARTAGO,
      zoom: 14,
      style: {
        version: 8,
        sources: {
          base: {
            type: "raster",
            tiles: ["https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap © CARTO",
          },
        },
        layers: [{ id: "base", type: "raster", source: "base" }],
      },
    });
    m.on("load", () => {
      m.addSource("predios", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({
        id: "halo",
        type: "circle",
        source: "predios",
        filter: ["==", ["get", "urgente"], true],
        paint: { "circle-radius": 18, "circle-color": "#ef4444", "circle-opacity": 0.25 },
      });
      m.addLayer({
        id: "predios",
        type: "circle",
        source: "predios",
        paint: {
          "circle-radius": ["+", 7, ["*", 2, ["get", "reportes"]]],
          "circle-color": ["get", "color"],
          "circle-stroke-width": ["case", ["get", "selected"], 4, 2],
          "circle-stroke-color": ["case", ["get", "selected"], "#111827", "#ffffff"],
        },
      });
      m.on("click", "predios", (e: maplibregl.MapLayerMouseEvent) => {
        const id = e.features?.[0]?.properties?.id;
        if (id) onSelectRef.current(String(id));
      });
      m.on("mouseenter", "predios", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "predios", () => (m.getCanvas().style.cursor = ""));
      (m.getSource("predios") as maplibregl.GeoJSONSource).setData(latest.current);
    });
    map.current = m;
    return () => m.remove();
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    latest.current = {
        type: "FeatureCollection",
        features: predios.map((p) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [p.lng, p.lat] },
          properties: {
            id: p.id,
            color: SEVERIDAD[p.severidadMax].color,
            reportes: p.reportes,
            urgente: p.estado === "verificar_urgente",
            selected: p.id === selectedId,
          },
        })),
      };
    (m.getSource("predios") as maplibregl.GeoJSONSource | undefined)?.setData(latest.current);
  }, [predios, selectedId]);

  useEffect(() => {
    const p = predios.find((p) => p.id === selectedId);
    if (p && map.current) map.current.flyTo({ center: [p.lng, p.lat], zoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return <div ref={el} className="map" />;
}
