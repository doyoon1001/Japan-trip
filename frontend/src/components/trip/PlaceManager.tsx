import { useState } from 'react';
import type { PlaceBase } from '../../types/api';
import { PlaceItem } from './PlaceItem';

interface PlaceManagerProps {
  places: PlaceBase[];
  days: number;
  onAdd: (place: PlaceBase) => void;
  onDelete: (index: number) => void;
  defaultLat?: number;
  defaultLng?: number;
}

export function PlaceManager({
  places,
  days,
  onAdd,
  onDelete,
  defaultLat = 35.6762,
  defaultLng = 139.6503,
}: PlaceManagerProps) {
  const [pName, setPName] = useState('');
  const [pDay, setPDay] = useState(1);
  const [pVisitOrder, setPVisitOrder] = useState(1);
  const [pLat, setPLat] = useState(defaultLat);
  const [pLng, setPLng] = useState(defaultLng);
  const [pDesc, setPDesc] = useState('');

  const effectiveDay = Math.min(Math.max(1, pDay), Math.max(1, days));

  const handleAddPlace = () => {
    if (!pName.trim()) {
      alert('장소명을 입력해주세요.');
      return;
    }

    const newPlace: PlaceBase = {
      name: pName.trim(),
      day: Number(effectiveDay),
      visit_order: Number(pVisitOrder),
      latitude: Number(pLat),
      longitude: Number(pLng),
      description: pDesc.trim() || null,
    };

    onAdd(newPlace);
    setPName('');
    setPDesc('');
    setPVisitOrder(places.length + 2);
  };

  return (
    <div className="border-t border-gray-200/80 pt-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 tracking-tight">방문 장소 추가</h3>

      <div className="bg-gray-50/80 p-5 rounded-2xl border border-gray-200/80 space-y-4 mb-6 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="form-label-sm">장소명 *</label>
            <input
              type="text"
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="예: 센소지"
              className="form-input-sm"
            />
          </div>
          <div>
            <label className="form-label-sm">몇 일차 (Day)</label>
            <input
              type="number"
              min={1}
              max={days}
              value={effectiveDay}
              onChange={(e) => setPDay(Number(e.target.value))}
              className="form-input-sm font-semibold text-indigo-600"
            />
          </div>
          <div>
            <label className="form-label-sm">방문 순서</label>
            <input
              type="number"
              min={1}
              value={pVisitOrder}
              onChange={(e) => setPVisitOrder(Number(e.target.value))}
              className="form-input-sm font-semibold text-indigo-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="form-label-sm">위도 (Latitude)</label>
            <input
              type="number"
              step="any"
              value={pLat}
              onChange={(e) => setPLat(Number(e.target.value))}
              className="form-input-sm"
            />
          </div>
          <div>
            <label className="form-label-sm">경도 (Longitude)</label>
            <input
              type="number"
              step="any"
              value={pLng}
              onChange={(e) => setPLng(Number(e.target.value))}
              className="form-input-sm"
            />
          </div>
        </div>

        <div>
          <label className="form-label-sm">설명</label>
          <input
            type="text"
            value={pDesc}
            onChange={(e) => setPDesc(e.target.value)}
            placeholder="예: 아사쿠사의 유명한 불교 사찰"
            className="form-input-sm"
          />
        </div>

        <button
          type="button"
          onClick={handleAddPlace}
          className="w-full py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 transition shadow-sm active:scale-[0.98]"
        >
          + 장소 리스트에 추가
        </button>
      </div>

      {places.length > 0 ? (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-800">
            추가된 장소 목록 ({places.length}개)
          </h4>
          {places.map((p, idx) => (
            <PlaceItem key={idx} place={p} onDelete={() => onDelete(idx)} />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 text-sm text-gray-400">
          아직 추가된 장소가 없습니다. 위에서 장소를 추가해 주세요.
        </div>
      )}
    </div>
  );
}
