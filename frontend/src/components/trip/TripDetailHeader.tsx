import type { TripOut } from '../../types/api';

interface TripDetailHeaderProps {
  trip: TripOut;
}

export function TripDetailHeader({ trip }: TripDetailHeaderProps) {
  return (
    <div className="glass-card p-6 md:p-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex items-center space-x-2 mb-2">
          <span className="bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full">
            📍 {trip.destination}
          </span>
          {trip.theme && (
            <span className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
              {trip.theme}
            </span>
          )}
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
          {trip.title}
        </h2>
      </div>
      <div className="text-xs md:text-sm text-gray-500 font-medium bg-gray-50 px-4 py-2.5 rounded-2xl border border-gray-200/60">
        💡 탭을 전환하여 상세 일정과 지도를 확인할 수 있습니다.
      </div>
    </div>
  );
}
