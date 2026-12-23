import type { TripOut } from '../../types/api';

interface TripDetailSidebarProps {
  trip: TripOut;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onBack: () => void;
  onDelete: () => void;
}

const TABS = [
  { id: 'itinerary', icon: '📅', label: '일정 관리' },
  { id: 'map', icon: '🗺️', label: '지도 보기' },
  { id: 'chat', icon: '💬', label: 'AI 어시스턴트' },
] as const;

export function TripDetailSidebar({
  trip,
  activeTab,
  onTabChange,
  onBack,
  onDelete,
}: TripDetailSidebarProps) {
  return (
    <>
      <div>
        <div className="flex items-center space-x-3 mb-8">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
            title="홈으로"
          >
            ←
          </button>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 tracking-tight truncate max-w-[160px]">
              {trip.title}
            </h1>
            <p className="text-xs text-gray-500 font-medium">📍 {trip.destination}</p>
          </div>
        </div>

        <nav className="space-y-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={activeTab === tab.id ? 'nav-item-active' : 'nav-item'}
            >
              <span className="mr-3 text-base">{tab.icon}</span> {tab.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="pt-6 border-t border-gray-200/60 mt-6 space-y-4">
        <div className="bg-gray-50/80 p-3.5 rounded-2xl border border-gray-200/60 text-xs text-gray-600 space-y-1">
          <p className="font-semibold text-gray-900">
            🗓️ {trip.start_date || '미정'} ~ {trip.end_date || '미정'}
          </p>
          <p>
            총 기간: <span className="font-bold text-indigo-600">{trip.days}일</span> / 장소:{' '}
            <span className="font-bold text-indigo-600">{trip.places.length}개</span>
          </p>
        </div>
        <button type="button" onClick={onDelete} className="btn-danger-soft">
          <span>🗑️ 여행 일정 삭제</span>
        </button>
      </div>
    </>
  );
}
