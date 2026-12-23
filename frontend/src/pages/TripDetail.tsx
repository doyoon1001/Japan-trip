import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ItineraryTab from '../components/ItineraryTab';
import { MapTab } from '../components/map/MapTab';
import { API_BASE, getAuthHeaders } from '../router';
import type { TripOut } from '../types/api';

export default function TripDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') || 'itinerary';

  const [trip, setTrip] = useState<TripOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTrip = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/trips/${id}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) {
        if (res.status === 404) throw new Error('존재하지 않거나 삭제된 여행 일정입니다.');
        throw new Error('여행 정보를 불러오지 못했습니다.');
      }
      const data = await res.json();
      setTrip(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrip();
  }, [id]);

  const handleTabChange = (tabName: string) => {
    setSearchParams({ tab: tabName });
  };

  const handleDeleteTrip = async () => {
    if (!trip || !window.confirm(`"${trip.title}" 여행을 삭제하시겠습니까?`)) return;
    try {
      const res = await fetch(`${API_BASE}/trips/${trip.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok && res.status !== 204) throw new Error('삭제 실패');
      navigate('/');
    } catch (err: any) {
      alert(err.message || '삭제 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
        <div className="bg-white/80 backdrop-blur-xl border border-gray-200 p-8 rounded-3xl text-center max-w-md w-full shadow-sm">
          <p className="text-red-600 font-semibold mb-6">{error || '여행 정보를 찾을 수 없습니다.'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition shadow-sm active:scale-[0.98]"
          >
            홈으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-950 flex flex-col md:flex-row">
      {/* Sidebar for Navigation / Context */}
      <aside className="w-full md:w-72 bg-white/80 backdrop-blur-2xl border-r border-gray-200/80 p-6 flex flex-col justify-between shrink-0 shadow-sm z-20">
        <div>
          {/* Brand / Back */}
          <div className="flex items-center space-x-3 mb-8">
            <button
              onClick={() => navigate('/')}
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

          {/* Tab Navigation */}
          <nav className="space-y-1.5">
            <button
              onClick={() => handleTabChange('itinerary')}
              className={`w-full flex items-center px-4 py-2.5 rounded-xl font-semibold text-sm transition shadow-sm ${
                activeTab === 'itinerary'
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-gray-700 hover:bg-gray-100/80 font-medium'
              }`}
            >
              <span className="mr-3 text-base">📅</span> 일정 관리
            </button>
            <button
              onClick={() => handleTabChange('map')}
              className={`w-full flex items-center px-4 py-2.5 rounded-xl font-semibold text-sm transition ${
                activeTab === 'map'
                  ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                  : 'text-gray-700 hover:bg-gray-100/80 font-medium'
              }`}
            >
              <span className="mr-3 text-base">🗺️</span> 지도 보기
            </button>
            <button
              onClick={() => handleTabChange('chat')}
              className={`w-full flex items-center px-4 py-2.5 rounded-xl font-semibold text-sm transition ${
                activeTab === 'chat'
                  ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                  : 'text-gray-700 hover:bg-gray-100/80 font-medium'
              }`}
            >
              <span className="mr-3 text-base">💬</span> AI 어시스턴트
            </button>
          </nav>
        </div>

        {/* Trip Meta & Delete Action */}
        <div className="pt-6 border-t border-gray-200/60 mt-6 space-y-4">
          <div className="bg-gray-50/80 p-3.5 rounded-2xl border border-gray-200/60 text-xs text-gray-600 space-y-1">
            <p className="font-semibold text-gray-900">🗓️ {trip.start_date || '미정'} ~ {trip.end_date || '미정'}</p>
            <p>총 기간: <span className="font-bold text-indigo-600">{trip.days}일</span> / 장소: <span className="font-bold text-indigo-600">{trip.places.length}개</span></p>
          </div>
          <button
            onClick={handleDeleteTrip}
            className="w-full py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-semibold text-xs transition flex items-center justify-center space-x-1"
          >
            <span>🗑️ 여행 일정 삭제</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Body */}
      <main className="flex-1 min-w-0 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {/* Top Title Card */}
          <div className="bg-white/80 backdrop-blur-xl border border-gray-200/80 rounded-3xl p-6 md:p-8 mb-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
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
              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">{trip.title}</h2>
            </div>
            <div className="text-xs md:text-sm text-gray-500 font-medium bg-gray-50 px-4 py-2.5 rounded-2xl border border-gray-200/60">
              💡 탭을 전환하여 상세 일정과 지도를 확인할 수 있습니다.
            </div>
          </div>

          {/* Tab Content Display */}
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-sm p-6 md:p-8 border border-gray-200/80">
            {activeTab === 'itinerary' && <ItineraryTab trip={trip} onUpdate={fetchTrip} />}

            {activeTab === 'map' && <MapTab trip={trip} />}

            {activeTab === 'chat' && (
              <div className="text-center py-20 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                <div className="text-5xl mb-3">💬</div>
                <h3 className="text-lg font-bold text-gray-900">AI 어시스턴트 (준비 중)</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                  AI와 실시간 대화를 통해 일정을 스마트하게 조정하고 추천받는 기능이 곧 제공됩니다.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
