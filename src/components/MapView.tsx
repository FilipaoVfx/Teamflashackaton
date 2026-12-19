import { useEffect, useRef } from "react";
import type * as GeoJSON from "geojson";
import * as maplibregl from "maplibre-gl";
import { CARTAGO, SEVERIDAD, type Predio } from "../types";
import { COLOR_GRUPO, grupoDe } from "../../shared/grupos";

export interface Capas {
  sismo: boolean;
  lugares: boolean;
}

interface Props {
  predios: Predio[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Clic en un punto del mapa que no es un predio: analizar ese lugar. */
  onPick: (lat: number, lng: number) => void;
  pick: { lat: number; lng: number } | null;
  capas: Capas;
}

const empty: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

export default function MapView({ predios, selectedId, onSelect, onPick, pick, capas }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const loaded = useRef(false);
  const latest = useRef<GeoJSON.FeatureCollection>(empty);
  const cb = useRef({ onSelect, onPick });
  cb.current = { onSelect, onPick };
  const capasRef = useRef(capas);
  capasRef.current = capas;

  useEffect(() => {
    const m = new maplibregl.Map({
      container: el.current!,
      center: CARTAGO,
      zoom: 14,
      // OpenFreeMap: mapa base vectorial libre, sin API key.
      style: "https://tiles.openfreemap.org/styles/positron",
      attributionControl: { customAttribution: "Overture Maps · USGS ShakeMap" },
    });

    m.on("load", async () => {
      // --- Intensidad sísmica (USGS ShakeMap, isosistas MMI) ---
      m.addSource("sismo", { type: "geojson", data: empty });
      m.addLayer({
        id: "sismo",
        type: "line",
        source: "sismo",
        paint: { "line-color": ["get", "color"], "line-width": 3, "line-opacity": 0.9 },
      });
      m.addLayer({
        id: "sismo-label",
        type: "symbol",
        source: "sismo",
        layout: {
          "symbol-placement": "line",
          "text-field": ["concat", "MMI ", ["to-string", ["get", "value"]]],
          "text-font": ["Noto Sans Bold"],
          "text-size": 12,
        },
        paint: { "text-color": "#7f1d1d", "text-halo-color": "#fff", "text-halo-width": 2 },
      });
      fetch("/api/shakemap")
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => j && (m.getSource("sismo") as maplibregl.GeoJSONSource).setData(j.contornos));

      // --- Lugares existentes (Overture Maps) ---
      m.addSource("lugares", { type: "geojson", data: empty });
      m.addLayer({
        id: "lugares",
        type: "circle",
        source: "lugares",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 13, 1.5, 17, 5],
          "circle-color": ["get", "color"],
          "circle-opacity": 0.75,
        },
      });
      fetch("/data/places-cartago.json")
        .then((r) => r.json())
        .then((d: { places: [number, number, string, string][] }) =>
          (m.getSource("lugares") as maplibregl.GeoJSONSource).setData({
            type: "FeatureCollection",
            features: d.places.map(([lon, lat, cat, nombre]) => ({
              type: "Feature",
              geometry: { type: "Point", coordinates: [lon, lat] },
              properties: { nombre, cat, color: COLOR_GRUPO[grupoDe(cat)] },
            })),
          }),
        );

      // --- Punto analizado ---
      m.addSource("pick", { type: "geojson", data: empty });
      m.addLayer({
        id: "pick-radio",
        type: "circle",
        source: "pick",
        paint: {
          // radio de 500 m en píxeles según zoom y latitud
          "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 10, 500 / 152.7, 20, (500 / 152.7) * 1024],
          "circle-color": "#111827",
          "circle-opacity": 0.06,
          "circle-stroke-color": "#111827",
          "circle-stroke-width": 1.5,
          "circle-stroke-opacity": 0.5,
        },
      });
      m.addLayer({
        id: "pick",
        type: "circle",
        source: "pick",
        paint: { "circle-radius": 6, "circle-color": "#111827", "circle-stroke-color": "#fff", "circle-stroke-width": 2 },
      });

      // --- Predios reportados ---
      m.addSource("predios", { type: "geojson", data: latest.current });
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

      m.on("click", (e) => {
        const hit = m.queryRenderedFeatures(e.point, { layers: ["predios"] })[0];
        if (hit?.properties?.id) cb.current.onSelect(String(hit.properties.id));
        else cb.current.onPick(e.lngLat.lat, e.lngLat.lng);
      });
      m.on("mouseenter", "predios", () => (m.getCanvas().style.cursor = "pointer"));
      m.on("mouseleave", "predios", () => (m.getCanvas().style.cursor = ""));

      loaded.current = true;
      applyCapas(m, capasRef.current);
    });
    map.current = m;
    return () => m.remove();
  }, []);

  useEffect(() => {
    if (map.current && loaded.current) applyCapas(map.current, capas);
  }, [capas]);

  useEffect(() => {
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
    (map.current?.getSource("predios") as maplibregl.GeoJSONSource | undefined)?.setData(latest.current);
  }, [predios, selectedId]);

  useEffect(() => {
    const src = map.current?.getSource("pick") as maplibregl.GeoJSONSource | undefined;
    src?.setData(
      pick
        ? { type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [pick.lng, pick.lat] }, properties: {} }] }
        : empty,
    );
  }, [pick]);

  useEffect(() => {
    const p = predios.find((p) => p.id === selectedId);
    if (p && map.current) map.current.flyTo({ center: [p.lng, p.lat], zoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return <div ref={el} className="map" />;
}

function applyCapas(m: maplibregl.Map, c: Capas) {
  const vis = (on: boolean) => (on ? "visible" : "none");
  for (const id of ["sismo", "sismo-label"]) m.setLayoutProperty(id, "visibility", vis(c.sismo));
  m.setLayoutProperty("lugares", "visibility", vis(c.lugares));
}
