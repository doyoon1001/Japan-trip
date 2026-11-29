import Map from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { MapRef, ViewStateChangeEvent } from 'react-map-gl/maplibre';

export interface MapContainerProps {
  initialViewState?: {
    longitude: number;
    latitude: number;
    zoom: number;
    bearing?: number;
    pitch?: number;
  };
  viewState?: {
    longitude: number;
    latitude: number;
    zoom: number;
    bearing?: number;
    pitch?: number;
  };
  onMove?: (evt: ViewStateChangeEvent) => void;
  children?: React.ReactNode;
  mapRef?: React.RefObject<MapRef | null>;
  className?: string;
}

export function MapContainer({
  initialViewState = { longitude: 139.6917, latitude: 35.6895, zoom: 12, bearing: 0, pitch: 0 },
  viewState,
  onMove,
  children,
  mapRef,
  className = "w-full h-full",
}: MapContainerProps) {
  // OpenFreeMap Liberty style URL
  const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Map
        ref={mapRef}
        initialViewState={initialViewState as any}
        viewState={viewState as any}
        onMove={onMove}
        mapStyle={MAP_STYLE}
        style={{ width: '100%', height: '100%' }}
      >
        {children}
      </Map>
    </div>
  );
}
