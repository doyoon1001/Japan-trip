import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { MapRef, ViewStateChangeEvent } from 'react-map-gl/maplibre';
import Map from 'react-map-gl/maplibre';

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
  // OpenFreeMap Positron style URL (깔끔한 밝은 톤, 여행 일정 핀이 잘 보임)
  const MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';

  // 스타일 로드 후 지명 레이어의 텍스트 필드를 한국어(name:ko -> name:en -> name)로 강제 변경
  const handleStyleLoad = (event: { target: maplibregl.Map }) => {
    const map = event.target;
    const style = map.getStyle();
    if (!style || !style.layers) return;

    for (const layer of style.layers) {
      if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
        try {
          map.setLayoutProperty(layer.id, 'text-field', [
            'coalesce',
            ['get', 'name:ko'],
            ['get', 'name:en'],
            ['get', 'name']
          ]);
        } catch {
          // ignore unsupported layers
        }
      }
    }
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Map
        ref={mapRef}
        initialViewState={initialViewState as any}
        viewState={viewState as any}
        onMove={onMove}
        mapStyle={MAP_STYLE}
        onLoad={handleStyleLoad}
        style={{ width: '100%', height: '100%' }}
      >
        {children}
      </Map>
    </div>
  );
}
