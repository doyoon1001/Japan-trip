import { useState } from 'react';
import { API_BASE, getAuthHeaders } from '../router';
import type { PlaceBase, TripOut } from '../types/api';

interface ItineraryTabProps {
  trip: TripOut;
  onUpdate: () => void;
}

export default function ItineraryTab({ trip, onUpdate }: ItineraryTabProps) {
  const [activeDay, setActiveDay] = useState<number>(1);
  const [addingForDay, setAddingForDay] = useState<number | null>(null);

  // New place form state
  const [name, setName] = useState('');
  const [visitOrder, setVisitOrder] = useState(1);
  const [latitude, setLatitude] = useState(35.6762);
  const [longitude, setLongitude] = useState(139.6503);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Group places by day
  const daysCount = trip.days || 1;
  const daysArray = Array.from({ length: daysCount }, (_, i) => i + 1);

  const placesByDay: { [day: number]: typeof trip.places } = {};
  daysArray.forEach((d) => {
    placesByDay[d] = trip.places
      .filter((p) => p.day === d)
      .sort((a, b) => a.visit_order - b.visit_order);
  });

  const handleDeletePlace = async (placeId: number) => {
    if (!window.confirm('이 장소를 일정에서 삭제하시겠습니까?')) return;
    try {
      // Filter out the place to delete and send all remaining places in PUT request
      const updatedPlaces = trip.places
        .filter((p) => p.id !== placeId)
        .map(({ name, day, visit_order, description, latitude, longitude }) => ({
          name,
          day,
          visit_order,
          description,
          latitude,
          longitude,
        }));

      const res = await fetch(`${API_BASE}/trips/${trip.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ places: updatedPlaces }),
      });

      if (!res.ok) throw new Error('장소 삭제에 실패했습니다.');
      onUpdate();
    } catch (err: any) {
      alert(err.message || '오류가 발생했습니다.');
    }
  };

  const handleAddPlaceSubmit = async (e: React.FormEvent, day: number) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('장소명을 입력해주세요.');
      return;
    }

    try {
      setSubmitting(true);
      const newPlaceBase: PlaceBase = {
        name: name.trim(),
        day,
        visit_order: Number(visitOrder),
        latitude: Number(latitude),
        longitude: Number(longitude),
        description: description.trim() || null,
      };

      const existingPlacesPayload = trip.places.map(
        ({ name, day, visit_order, description, latitude, longitude }) => ({
          name,
          day,
          visit_order,
          description,
          latitude,
          longitude,
        })
      );

      const updatedPlaces = [...existingPlacesPayload, newPlaceBase];

      const res = await fetch(`${API_BASE}/trips/${trip.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ places: updatedPlaces }),
      });

      if (!res.ok) throw new Error('장소 추가에 실패했습니다.');

      // Reset form
      setName('');
      setDescription('');
      setAddingForDay(null);
      onUpdate();
    } catch (err: any) {
      alert(err.message || '오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* AI Itinerary Overview if available */}
      {trip.itinerary && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6 shadow-sm">
          <h3 className="text-md font-bold text-indigo-900 mb-2 flex items-center">
            <span className="mr-2">✨</span> AI 생성 일정 개요
          </h3>
          <div className="text-sm text-indigo-800 whitespace-pre-line leading-relaxed">
            {trip.itinerary}
          </div>
        </div>
      )}

      {/* Day Selector Tabs */}
      <div className="flex space-x-2 overflow-x-auto pb-2 border-b border-gray-200">
        {daysArray.map((d) => (
          <button
            key={d}
            onClick={() => setActiveDay(d)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition whitespace-nowrap ${
              activeDay === d
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Day {d} ({placesByDay[d]?.length || 0}개 장소)
          </button>
        ))}
      </div>

      {/* Active Day Content */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">
            Day {activeDay} 일정 상세
          </h3>
          <button
            onClick={() => {
              setAddingForDay(activeDay);
              setVisitOrder((placesByDay[activeDay]?.length || 0) + 1);
            }}
            className="text-xs px-3 py-1.5 bg-indigo-50 text-indigo-700 font-semibold rounded-lg hover:bg-indigo-100 transition"
          >
            + 이 날짜에 장소 추가
          </button>
        </div>

        {/* Add Place Modal / Inline Form */}
        {addingForDay === activeDay && (
          <form
            onSubmit={(e) => handleAddPlaceSubmit(e, activeDay)}
            className="bg-white p-5 rounded-xl border border-indigo-200 shadow-md space-y-4"
          >
            <h4 className="font-semibold text-gray-900 text-sm">Day {activeDay} 장소 추가</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">장소명 *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="예: 도쿄 타워"
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">방문 순서</label>
                <input
                  type="number"
                  min={1}
                  value={visitOrder}
                  onChange={(e) => setVisitOrder(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">위도 (Latitude)</label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">경도 (Longitude)</label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">설명</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="예: 전망대에서 도쿄 전경 감상"
                className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setAddingForDay(null)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? '추가 중...' : '추가하기'}
              </button>
            </div>
          </form>
        )}

        {/* Timeline Items */}
        {placesByDay[activeDay] && placesByDay[activeDay].length > 0 ? (
          <div className="relative border-l-2 border-indigo-200 ml-4 pl-6 space-y-6">
            {placesByDay[activeDay].map((place, idx) => (
              <div key={place.id || idx} className="relative group">
                {/* Timeline Dot */}
                <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-indigo-600 border-2 border-white shadow"></div>

                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow transition flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
                        {place.visit_order}
                      </span>
                      <h4 className="font-bold text-gray-900">{place.name}</h4>
                    </div>
                    {place.description && (
                      <p className="text-sm text-gray-600 mt-1">{place.description}</p>
                    )}
                    <div className="text-xs text-gray-400 mt-2 flex items-center space-x-3">
                      <span>위도: {place.latitude}</span>
                      <span>경도: {place.longitude}</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline"
                      >
                        구글 지도 보기 ↗
                      </a>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeletePlace(place.id)}
                    className="text-gray-400 hover:text-red-600 text-sm p-1 transition"
                    title="장소 삭제"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200 shadow-sm">
            <p className="text-gray-500 text-sm">Day {activeDay}에 등록된 장소가 없습니다.</p>
            <button
              onClick={() => {
                setAddingForDay(activeDay);
                setVisitOrder(1);
              }}
              className="mt-3 inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700"
            >
              + 첫 장소 추가하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
