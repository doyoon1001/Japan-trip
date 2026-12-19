import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">✈️</span>
            <h1 className="text-xl font-bold text-indigo-600">Japan Trip Planner</h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-700">
              환영합니다, <span className="text-indigo-600">{user?.nickname}</span>님!
            </span>
            <button
              onClick={logout}
              className="text-sm px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition"
            >
              로그아웃
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">내 여행 일정 목록</h2>
            <p className="text-sm text-gray-500 mt-1">저장된 일본 여행 계획을 확인하고 관리하세요.</p>
          </div>
          <Link
            to="/trips/new"
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg shadow hover:bg-indigo-700 transition"
          >
            <span className="mr-2 text-lg">+</span> 새 여행 만들기
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-xl shadow-sm p-6 animate-pulse h-48">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            ))}
          </div>
        ) : trips.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm border border-dashed border-gray-300">
            <div className="text-5xl mb-3">🌴</div>
            <h3 className="text-lg font-medium text-gray-900">등록된 여행 일정이 없습니다</h3>
            <p className="text-sm text-gray-500 mt-1 mb-6">새로운 여행 일정을 수동으로 생성해 보세요.</p>
            <Link
              to="/trips/new"
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition"
            >
              새 여행 만들기
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip) => (
              <div
                key={trip.id}
                onClick={() => navigate(`/trips/${trip.id}`)}
                className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer p-6 border border-gray-100 flex flex-col justify-between relative group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                      📍 {trip.destination}
                    </span>
                    {trip.theme && (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {trip.theme}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition mb-2">
                    {trip.title}
                  </h3>
                  <div className="text-sm text-gray-600 space-y-1 mb-4">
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
                    className="text-red-500 hover:text-red-700 font-medium p-1 transition"
                    title="여행 삭제"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
