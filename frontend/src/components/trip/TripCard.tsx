import type { MouseEvent } from 'react';
import { motion } from 'framer-motion';
import type { TripListItem } from '../../types/api';

interface TripCardProps {
  trip: TripListItem;
  index: number;
  onSelect: (id: number) => void;
  onDelete: (e: MouseEvent, id: number) => void;
}

export function TripCard({ trip, index, onSelect, onDelete }: TripCardProps) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{
        type: 'spring',
        damping: 25,
        stiffness: 300,
        delay: index * 0.05,
      }}
      onClick={() => onSelect(trip.id)}
      className="bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-indigo-300 transition-all duration-300 cursor-pointer p-6 border border-gray-200/80 flex flex-col justify-between relative group active:scale-[0.98]"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
            📍 {trip.destination}
          </span>
          {trip.theme && (
            <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md font-medium">
              {trip.theme}
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition mb-2 tracking-tight">
          {trip.title}
        </h3>

        <div className="text-sm text-gray-700 space-y-1 mb-4">
          <p>
            🗓️ 기간: {trip.start_date || '미정'} ~ {trip.end_date || '미정'} ({trip.days}일)
          </p>
          <p>
            📌 등록된 장소: <span className="font-semibold text-gray-900">{trip.place_count}개</span>
          </p>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
        <span>작성일: {new Date(trip.created_at).toLocaleDateString()}</span>
        <button
          type="button"
          onClick={(e) => onDelete(e, trip.id)}
          className="text-red-500 hover:text-red-700 font-medium p-2 transition min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-red-50"
          title="여행 삭제"
        >
          삭제
        </button>
      </div>
    </motion.div>
  );
}
