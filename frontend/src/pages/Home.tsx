import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE, getAuthHeaders } from '../router';
import type { TripListItem } from '../types/api';

export default function Home() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/trips`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `여행 목록을 불러오지 못했습니다 (${res.status})`);
      }
      const data = await res.json();
      setTrips(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || '알 수 없는 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!window.confirm('정말 이 여행 일정을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`${API_BASE}/trips/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok && res.status !== 204) {
        throw new Error('삭제에 실패했습니다.');
      }
      setTrips((prev) => prev.filter((t) => t.id !== id));
    } catch (err: any) {
      alert(err.message || '삭제 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 flex flex-col md:flex-row">
      {/* macOS / iPadOS Style Sidebar */}
      <aside className="w-full md:w-72 bg-white/80 backdrop-blur-2xl border-r border-gray-200/80 p-6 flex flex-col justify-between shrink-0 shadow-sm z-20">
        <div>
          {/* Brand */}
          <div className="flex items-center space-x-3 mb-8">
            <span className="text-3xl">✈️</span>
            <div>
              <h1 className="text-lg font-extrabold text-gray-900 tracking-tight">Japan Trip</h1>
              <p className="text-xs text-gray-500 font-medium">Planner Workspace</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <Link
              to="/"
              className="flex items-center px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-600 font-semibold text-sm transition shadow-sm"
            >
              <span className="mr-3 text-base">🗺️</span> 내 여행 일정
            </Link>
            <Link
              to="/trips/new"
              className="flex items-center px-4 py-2.5 rounded-xl text-gray-700 hover:bg-gray-100/80 font-medium text-sm transition"
            >
              <span className="mr-3 text-base">➕</span> 새 여행 만들기
            </Link>
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className="pt-6 border-t border-gray-200/60 mt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center shrink-0">
                {user?.nickname?.[0] || 'U'}
              </div>
              <div className="truncate">
                <p className="text-xs text-gray-500">환영합니다</p>
                <p className="text-sm font-bold text-gray-900 truncate">{user?.nickname}님</p>
              </div>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full py-2 px-3 bg-gray-50 hover:bg-red-50 hover:text-red-600 border border-gray-200 rounded-xl text-gray-700 font-semibold text-xs transition flex items-center justify-center space-x-2"
          >
            <span>로그아웃</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {/* Header Bar inside Workspace */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 pb-6 border-b border-gray-200/60 gap-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">내 여행 일정 목록</h2>
              <p className="text-sm text-gray-500 mt-1">저장된 일본 여행 계획을 확인하고 관리하세요.</p>
            </div>
            <Link
              to="/trips/new"
              className="inline-flex items-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 active:scale-[0.98]"
            >
              <span className="mr-2 text-lg">+</span> 새 여행 만들기
            </Link>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-xl">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white/80 backdrop-blur-md rounded-2xl shadow-sm p-6 animate-pulse h-48 border border-gray-200/60">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                </div>
              ))}
            </div>
          ) : trips.length === 0 ? (
            <div className="text-center py-20 bg-white/80 backdrop-blur-md rounded-3xl shadow-sm border border-dashed border-gray-300">
              <div className="text-5xl mb-3">🌴</div>
              <h3 className="text-lg font-bold text-gray-900">등록된 여행 일정이 없습니다</h3>
              <p className="text-sm text-gray-500 mt-1 mb-6">새로운 여행 일정을 수동으로 생성해 보세요.</p>
              <Link
                to="/trips/new"
                className="inline-flex items-center px-4 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition"
              >
                새 여행 만들기
              </Link>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              <AnimatePresence mode="popLayout">
                {trips.map((trip, index) => (
                  <motion.div
                    layout
                    key={trip.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{
                      type: 'spring',
                      damping: 25,
                      stiffness: 300,
                      delay: index * 0.05
                    }}
                    onClick={() => navigate(`/trips/${trip.id}`)}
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
                        <p>📌 등록된 장소: <span className="font-semibold text-gray-900">{trip.place_count}개</span></p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                      <span>작성일: {new Date(trip.created_at).toLocaleDateString()}</span>
                      <button
                        onClick={(e) => handleDelete(e, trip.id)}
                        className="text-red-500 hover:text-red-700 font-medium p-2 transition min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-red-50"
                        title="여행 삭제"
                      >
                        삭제
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
