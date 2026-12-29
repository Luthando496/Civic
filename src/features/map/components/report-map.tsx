"use client";

/**
 * The community map: every public report as a pin, grouped into numbered
 * circles when they are close together. Click a circle to zoom in, click a pin
 * to see a small card with a link to the report.
 *
 * The card is built with textContent, never as HTML, because report titles are
 * typed by residents and must not be able to inject markup.
 */
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { loadMapLibre, MAP_STYLE_URL, SOUTH_AFRICA_CENTRE, SOUTH_AFRICA_ZOOM } from "@/lib/map/maplibre";
import { STATUS_LABELS, type ReportStatus } from "@/features/status/rules";
import { GROUP_COLOURS, pinBounds, pinsToGeoJson, type MapPin } from "../pins";

const SOURCE = "reports";

export function ReportMap({ pins }: { pins: MapPin[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;

    async function start() {
      const maplibre = await loadMapLibre();
      if (cancelled || !container.current) return;

      try {
        map = new maplibre.Map({
          container: container.current,
          style: MAP_STYLE_URL,
          center: SOUTH_AFRICA_CENTRE,
          zoom: SOUTH_AFRICA_ZOOM,
          attributionControl: { compact: true },
        });
        const current = map;
        current.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

        current.on("load", () => {
          current.addSource(SOURCE, {
            type: "geojson",
            data: pinsToGeoJson(pins),
            cluster: true,
            clusterRadius: 45,
            clusterMaxZoom: 14,
          });

          current.addLayer({
            id: "clusters",
            type: "circle",
            source: SOURCE,
            filter: ["has", "point_count"],
            paint: {
              "circle-color": "#0f2e3a",
              "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 50, 26],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
            },
          });
          current.addLayer({
            id: "cluster-count",
            type: "symbol",
            source: SOURCE,
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-font": ["Noto Sans Bold"],
              "text-size": 13,
              "text-allow-overlap": true,
            },
            paint: { "text-color": "#ffffff" },
          });
          current.addLayer({
            id: "pins",
            type: "circle",
            source: SOURCE,
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": [
                "match",
                ["get", "group"],
                "resolved",
                GROUP_COLOURS.resolved,
                "progress",
                GROUP_COLOURS.progress,
                GROUP_COLOURS.open,
              ],
              "circle-radius": 9,
              "circle-stroke-width": 2.5,
              "circle-stroke-color": "#ffffff",
            },
          });

          const bounds = pinBounds(pins);
          if (bounds) {
            const [west, south, east, north] = bounds;
            current.fitBounds(
              [
                [west, south],
                [east, north],
              ],
              { padding: 60, maxZoom: 14, duration: 0 },
            );
          }
        });

        // Click a numbered circle: zoom in to it.
        current.on("click", "clusters", async (event) => {
          const feature = event.features?.[0];
          if (!feature || feature.geometry.type !== "Point") return;
          const source = current.getSource(SOURCE) as import("maplibre-gl").GeoJSONSource;
          const zoom = await source.getClusterExpansionZoom(Number(feature.properties?.cluster_id));
          current.easeTo({ center: feature.geometry.coordinates as [number, number], zoom });
        });

        // Click a pin: show its card.
        current.on("click", "pins", (event) => {
          const feature = event.features?.[0];
          if (!feature || feature.geometry.type !== "Point") return;
          const props = feature.properties as Record<string, string>;

          const card = document.createElement("div");
          card.className = "grid max-w-60 gap-1 text-sm";
          const add = (tag: string, text: string, className: string) => {
            const element = document.createElement(tag);
            element.textContent = text;
            element.className = className;
            card.append(element);
            return element;
          };
          add("p", `${props.code} · ${props.category}`, "text-xs text-neutral-600");
          add("p", props.title, "font-bold leading-snug text-neutral-900");
          add(
            "p",
            [STATUS_LABELS[props.status as ReportStatus] ?? props.status, props.suburb]
              .filter(Boolean)
              .join(" · "),
            "text-xs text-neutral-700",
          );
          const link = add("a", "View report", "mt-1 font-semibold text-sky-800 underline") as HTMLAnchorElement;
          // The id is a database uuid, but encode it anyway.
          link.href = `/reports/${encodeURIComponent(props.id)}`;

          new maplibre.Popup({ offset: 14, closeButton: true, maxWidth: "260px" })
            .setLngLat(feature.geometry.coordinates as [number, number])
            .setDOMContent(card)
            .addTo(current);
        });

        for (const layer of ["clusters", "pins"]) {
          current.on("mouseenter", layer, () => (current.getCanvas().style.cursor = "pointer"));
          current.on("mouseleave", layer, () => (current.getCanvas().style.cursor = ""));
        }
        current.on("error", (event) => {
          if (!current.isStyleLoaded() && /style/i.test(String(event.error?.message))) setFailed(true);
        });
      } catch {
        setFailed(true);
      }
    }

    void start();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [pins]);

  return (
    <div className="grid gap-2">
      <div
        ref={container}
        role="application"
        aria-label="Map of community reports. Use the list view for a keyboard-friendly version."
        className="h-[28rem] w-full overflow-hidden rounded-2xl border bg-muted sm:h-[34rem]"
      />
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          The map could not load. Check your connection and refresh the page, or use the list view.
        </p>
      )}
    </div>
  );
}
