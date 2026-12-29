"use client";

/**
 * A map where the person drops a pin on the problem.
 *
 * MapLibre needs the browser (it draws on a canvas), so it is loaded inside an
 * effect and never runs on the server. Tiles come from OpenFreeMap, which needs
 * no account or key. The chosen position is written into two hidden inputs so
 * it travels with the form; the server checks it again.
 */
import "maplibre-gl/dist/maplibre-gl.css";
import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { Button } from "@/components/ui/button";
import { SA_BOUNDS } from "../schema";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const SOUTH_AFRICA_CENTRE: [number, number] = [24.5, -29.0]; // [lng, lat]

type Point = { lat: number; lng: number };

function insideSouthAfrica({ lat, lng }: Point) {
  return (
    lat >= SA_BOUNDS.latMin && lat <= SA_BOUNDS.latMax && lng >= SA_BOUNDS.lngMin && lng <= SA_BOUNDS.lngMax
  );
}

export function LocationPicker({
  initial,
  errors,
}: {
  initial?: Point;
  errors?: string[];
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [point, setPoint] = useState<Point | null>(initial ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mapFailed, setMapFailed] = useState(false);

  const pointRef = useRef<Point | null>(point);

  function choose(next: Point) {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!insideSouthAfrica(next)) {
      setNotice("That spot is outside South Africa. Please choose a place inside the country.");
      // Put a dragged pin back where it was.
      const previous = pointRef.current;
      if (marker && previous) marker.setLngLat([previous.lng, previous.lat]);
      return;
    }
    setNotice(null);
    setPoint(next);
    pointRef.current = next;
    if (map && marker) marker.setLngLat([next.lng, next.lat]).addTo(map);
  }

  // Map event handlers are created once, so they call the latest `choose` through a ref.
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  });

  useEffect(() => {
    let cancelled = false;

    async function start() {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !container.current) return;
      // See scripts/copy-maplibre-worker.mjs for why the worker is served from /public.
      maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

      try {
        const map = new maplibre.Map({
          container: container.current,
          style: STYLE_URL,
          center: initial ? [initial.lng, initial.lat] : SOUTH_AFRICA_CENTRE,
          zoom: initial ? 15 : 4.5,
          attributionControl: { compact: true },
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

        const marker = new maplibre.Marker({ draggable: true, color: "#0f5f73" });
        if (initial) marker.setLngLat([initial.lng, initial.lat]).addTo(map);

        map.on("click", (event) => {
          chooseRef.current({ lat: event.lngLat.lat, lng: event.lngLat.lng });
        });
        marker.on("dragend", () => {
          const { lat, lng } = marker.getLngLat();
          chooseRef.current({ lat, lng });
        });
        map.on("error", (event) => {
          // A missing tile is normal on a bad connection; only give up if the style itself fails.
          if (!map.isStyleLoaded() && /style/i.test(String(event.error?.message))) setMapFailed(true);
        });

        mapRef.current = map;
        markerRef.current = marker;
      } catch {
        setMapFailed(true);
      }
    }

    void start();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map is created once; `initial` only seeds it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function findMe() {
    if (!("geolocation" in navigator)) {
      setNotice("Your browser cannot share your location. Please tap the map instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const next = { lat: coords.latitude, lng: coords.longitude };
        choose(next);
        if (insideSouthAfrica(next)) mapRef.current?.flyTo({ center: [next.lng, next.lat], zoom: 16 });
      },
      () => setNotice("We could not get your location. Please tap the map instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="grid gap-2">
      <span id="location-label" className="text-sm font-semibold">
        Where is the problem?
      </span>
      <p id="location-help" className="text-xs text-muted-foreground">
        Zoom in and tap the map to drop a pin. You can drag the pin to adjust it. The pin is shown
        publicly, so place it on the problem, not on your home.
      </p>

      <div
        ref={container}
        role="application"
        aria-labelledby="location-label"
        aria-describedby="location-help"
        className="h-72 w-full overflow-hidden rounded-xl border bg-muted sm:h-96"
      />
      {mapFailed && (
        <p role="alert" className="text-sm text-destructive">
          The map could not load. Check your connection and refresh the page.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={findMe} className="h-10 gap-2 rounded-xl">
          <LocateFixed aria-hidden className="size-4" />
          Use my current location
        </Button>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {point ? `Pin placed (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})` : "No pin placed yet."}
        </p>
      </div>

      {notice && (
        <p role="status" className="text-sm text-destructive">
          {notice}
        </p>
      )}
      {errors && (
        <p id="location-error" className="text-sm text-destructive">
          {errors[0]}
        </p>
      )}

      <input type="hidden" name="lat" value={point ? String(point.lat) : ""} />
      <input type="hidden" name="lng" value={point ? String(point.lng) : ""} />
    </div>
  );
}
