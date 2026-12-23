import type { PlaceBase } from '../../types/api';

interface PlaceItemProps {
  place: PlaceBase;
  onDelete: () => void;
}

export function PlaceItem({ place, onDelete }: PlaceItemProps) {
  return (
    <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-gray-200/80 text-sm shadow-sm">
      <div>
        <span className="inline-block px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-md font-bold text-xs mr-2">
          Day {place.day} (#{place.visit_order})
        </span>
        <span className="font-bold text-gray-900">{place.name}</span>
        {place.description && (
          <span className="text-gray-500 ml-2 text-xs">({place.description})</span>
        )}
        <div className="text-xs text-gray-400 mt-1 flex items-center space-x-3">
          <span>
            좌표: {place.latitude}, {place.longitude}
          </span>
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
        type="button"
        onClick={onDelete}
        className="text-red-500 hover:text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-red-50 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
      >
        삭제
      </button>
    </div>
  );
}
