import { Marker } from 'react-map-gl/maplibre';
import type { PlaceOut } from '../../types/api';

const DAY_COLORS = [
  'bg-blue-600 hover:bg-blue-700 text-white',
  'bg-emerald-600 hover:bg-emerald-700 text-white',
  'bg-amber-600 hover:bg-amber-700 text-white',
  'bg-purple-600 hover:bg-purple-700 text-white',
  'bg-rose-600 hover:bg-rose-700 text-white',
  'bg-cyan-600 hover:bg-cyan-700 text-white',
  'bg-indigo-600 hover:bg-indigo-700 text-white',
  'bg-teal-600 hover:bg-teal-700 text-white',
];

export interface MarkersProps {
  places: PlaceOut[];
  selectedPlaceId?: number | null;
  onSelectPlace?: (place: PlaceOut) => void;
  activeDay?: number | null;
}

export function Markers({ places, selectedPlaceId, onSelectPlace, activeDay }: MarkersProps) {
  const filteredPlaces = activeDay
    ? places.filter(p => p.day === activeDay)
    : places;

  return (
    <>
      {filteredPlaces.map((place) => {
        const isSelected = selectedPlaceId === place.id;
        const colorClass = DAY_COLORS[(place.day - 1) % DAY_COLORS.length];

        return (
          <Marker
            key={place.id}
            latitude={place.latitude}
            longitude={place.longitude}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onSelectPlace?.(place);
            }}
          >
            <div
              className={`cursor-pointer flex items-center justify-center rounded-full shadow-lg transition-transform duration-200 font-bold ${
                isSelected
                  ? 'scale-125 ring-4 ring-offset-2 ring-blue-400 z-50 shadow-2xl'
                  : 'hover:scale-110'
              } ${colorClass}`}
              style={{
                width: isSelected ? '36px' : '30px',
                height: isSelected ? '36px' : '30px',
                fontSize: '13px',
              }}
              title={`[Day ${place.day}] ${place.name} (${place.visit_order})`}
            >
              {place.visit_order || place.day}
            </div>
          </Marker>
        );
      })}
    </>
  );
}
