import { useState, useEffect, useRef, useMemo } from 'react';
import type { MapRef } from 'react-map-gl/maplibre';
import maplibregl from 'maplibre-gl';
import { MapContainer } from './MapContainer';
import { Markers } from './Markers';
import { PathLayer } from './PathLayer';
import { useTrip } from '../../hooks/api/useTrips';
import type { TripOut, PlaceOut } from '../../types/api';

export interface MapTabProps {
  trip?: TripOut;
  tripId?: number;
  selectedPlaceId?: number | null;
  onSelectPlace?: (place: PlaceOut | null) => void;
}

export function MapTab({
  trip: propTrip,
  tripId,
  selectedPlaceId: propSelectedPlaceId,
  onSelectPlace: propOnSelectPlace,
}: MapTabProps) {
  // If tripId is provided and no propTrip, fetch trip data
  const { data: fetchedTrip, isLoading, error } = useTrip(tripId ?? 0, !propTrip && !!tripId);
  const trip = propTrip || fetchedTrip;

  const [internalSelectedPlaceId, setInternalSelectedPlaceId] = useState<number | null>(null);
  const selectedPlaceId = propSelectedPlaceId !== undefined ? propSelectedPlaceId : internalSelectedPlaceId;

  const handleSelectPlace = (place: PlaceOut | null) => {
    if (propOnSelectPlace) {
      propOnSelectPlace(place);
    }
    setInternalSelectedPlaceId(place ? place.id : null);
  };

  const [activeDay, setActiveDay] = useState<number | null>(null); // null means all days
  const mapRef = useRef<MapRef | null>(null);

  const places = useMemo(() => trip?.places || [], [trip]);

  // Available days list
  const days = useMemo(() => {
    if (!places.length) return [];
    const uniqueDays = Array.from(new Set(places.map((p) => p.day))).sort((a, b) => a - b);
    return uniqueDays;
  }, [places]);

  // Selected place object
  const selectedPlace = useMemo(() => {
    if (!selectedPlaceId) return null;
    return places.find((p) => p.id === selectedPlaceId) || null;
  }, [places, selectedPlaceId]);

  // Fit bounds to places
  const handleFitBounds = (targetPlaces: PlaceOut[] = places) => {
    if (!mapRef.current || targetPlaces.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();
    targetPlaces.forEach((p) => {
      bounds.extend([p.longitude, p.latitude]);
    });

    mapRef.current.fitBounds(bounds, {
      padding: { top: 60, bottom: 60, left: 60, right: 60 },
      maxZoom: 15,
      duration: 1000,
    });
  };

  // Auto fit bounds when trip or activeDay changes
  useEffect(() => {
    if (places.length > 0) {
      const target = activeDay ? places.filter((p) => p.day === activeDay) : places;
      if (target.length > 0) {
        handleFitBounds(target);
      }
    }
  }, [trip, activeDay, places.length]);

  // If selected place changes, fly to it
  useEffect(() => {
    if (selectedPlace && mapRef.current) {
      mapRef.current.flyTo({
        center: [selectedPlace.longitude, selectedPlace.latitude],
        zoom: 15,
        duration: 1000,
      });
    }
  }, [selectedPlace]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-xl">
        <p className="text-gray-500 animate-pulse">지도 데이터를 불러오는 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96 bg-red-50 rounded-xl">
        <p className="text-red-600">지도를 불러오는데 실패했습니다.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] min-h-[500px] w-full rounded-xl overflow-hidden shadow-md border border-gray-200 bg-white">
      {/* Top Control Bar / Day Filter */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 bg-white border-b border-gray-200 z-10 gap-2">
        <div className="flex items-center space-x-2 overflow-x-auto py-1">
          <button
            onClick={() => setActiveDay(null)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeDay === null
                ? 'bg-blue-600 text-white shadow'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            전체 일정
          </button>
          {days.map((day) => (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeDay === day
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Day {day}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleFitBounds(activeDay ? places.filter((p) => p.day === activeDay) : places)}
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors flex items-center space-x-1"
            title="모든 마커가 보이도록 지도 영역 조절"
          >
            <span>📍 전체 뷰 맞추기</span>
          </button>
        </div>
      </div>

      {/* Map Area & Selected Place Overlay */}
      <div className="relative flex-1 w-full h-full">
        <MapContainer mapRef={mapRef}>
          <PathLayer places={places} activeDay={activeDay} />
          <Markers
            places={places}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={handleSelectPlace}
            activeDay={activeDay}
          />
        </MapContainer>

        {/* Selected Place Card Overlay */}
        {selectedPlace && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-white/95 backdrop-blur-sm rounded-xl shadow-xl border border-gray-200 p-4 z-20 animate-fadeIn">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-block px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-semibold rounded mb-1">
                  Day {selectedPlace.day} · 방문순서 {selectedPlace.visit_order}
                </span>
                <h3 className="text-base font-bold text-gray-900">{selectedPlace.name}</h3>
              </div>
              <button
                onClick={() => handleSelectPlace(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold px-1"
                aria-label="닫기"
              >
                ×
              </button>
            </div>
            {selectedPlace.description && (
              <p className="mt-2 text-sm text-gray-600 line-clamp-3">{selectedPlace.description}</p>
            )}
            <div className="mt-3 pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-500">
              <span>위도: {selectedPlace.latitude.toFixed(4)}</span>
              <span>경도: {selectedPlace.longitude.toFixed(4)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
