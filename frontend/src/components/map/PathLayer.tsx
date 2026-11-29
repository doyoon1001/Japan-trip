import { useMemo } from 'react';
import { Source, Layer } from 'react-map-gl/maplibre';
import type { FeatureCollection, LineString } from 'geojson';
import type { PlaceOut } from '../../types/api';

const DAY_HEX_COLORS = [
  '#2563eb', // blue-600
  '#059669', // emerald-600
  '#d97706', // amber-600
  '#7c3aed', // purple-600
  '#e11d48', // rose-600
  '#0891b2', // cyan-600
  '#4f46e5', // indigo-600
  '#0d9488', // teal-600
];

export interface PathLayerProps {
  places: PlaceOut[];
  activeDay?: number | null;
}

export function PathLayer({ places, activeDay }: PathLayerProps) {
  const geoJsonData = useMemo<FeatureCollection<LineString>>(() => {
    // Group places by day
    const dayMap = new Map<number, PlaceOut[]>();

    // Sort places by day and visit_order
    const sorted = [...places].sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      return a.visit_order - b.visit_order;
    });

    for (const place of sorted) {
      if (!dayMap.has(place.day)) {
        dayMap.set(place.day, []);
      }
      dayMap.get(place.day)!.push(place);
    }

    const features: any[] = [];

    dayMap.forEach((dayPlaces, day) => {
      if (dayPlaces.length < 2) return; // Need at least 2 points for a line
      if (activeDay && activeDay !== day) return; // Filter by activeDay if specified

      const coordinates = dayPlaces.map((p) => [p.longitude, p.latitude]);
      const color = DAY_HEX_COLORS[(day - 1) % DAY_HEX_COLORS.length];

      features.push({
        type: 'Feature',
        properties: {
          day,
          color,
        },
        geometry: {
          type: 'LineString',
          coordinates,
        },
      });
    });

    return {
      type: 'FeatureCollection',
      features,
    };
  }, [places, activeDay]);

  if (geoJsonData.features.length === 0) {
    return null;
  }

  return (
    <Source id="trip-paths" type="geojson" data={geoJsonData}>
      <Layer
        id="trip-paths-layer"
        type="line"
        paint={{
          'line-color': ['get', 'color'],
          'line-width': 4,
          'line-opacity': 0.85,
          'line-dasharray': [2, 1],
        }}
        layout={{
          'line-cap': 'round',
          'line-join': 'round',
        }}
      />
    </Source>
  );
}
