import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ItineraryTab from '../components/ItineraryTab';
import { API_BASE, getAuthHeaders } from '../router';
import type { TripOut } from '../router';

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-red-50 border border-red-200 p-6 rounded-xl text-center max-w-md w-full">
          <p className="text-red-700 font-medium mb-4">{error || '여행 정보를 찾을 수 없습니다.'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
          >
            홈으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-12">
      {/* Header Banner */}
      <div className="bg-indigo-600 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => navigate('/')}
              className="text-xs sm:text-sm text-indigo-100 hover:text-white flex items-center bg-indigo-700/50 px-3 py-1.5 rounded-lg transition"
            >
              ← 목록으로 돌아가기
            </button>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleDeleteTrip}
                className="text-xs bg-red-600/80 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg transition font-medium"
              >
                여행 삭제
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <span className="bg-indigo-500/80 text-indigo-100 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                  {trip.destination}
                </span>
                {trip.theme && (
                  <span className="bg-indigo-500/80 text-indigo-100 text-xs px-2.5 py-0.5 rounded-full">
                    {trip.theme}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{trip.title}</h1>
            </div>
            <div className="text-sm text-indigo-100 bg-indigo-700/40 p-3 rounded-xl border border-indigo-500/30">
              <p>🗓️ 일정 기간: {trip.start_date || '미정'} ~ {trip.end_date || '미정'} ({trip.days}일)</p>
              <p className="mt-1">📍 총 장소 수: <span className="font-bold text-white">{trip.places.length}개</span></p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex border-b border-gray-200 bg-white rounded-t-xl shadow-sm px-4 pt-2">
          <button
            onClick={() => handleTabChange('itinerary')}
            className={`py-3 px-6 font-semibold text-sm border-b-2 transition ${
              activeTab === 'itinerary'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            📅 일정 탭
          </button>
          <button
            onClick={() => handleTabChange('map')}
            className={`py-3 px-6 font-semibold text-sm border-b-2 transition ${
              activeTab === 'map'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🗺️ 지도 탭
          </button>
          <button
            onClick={() => handleTabChange('chat')}
            className={`py-3 px-6 font-semibold text-sm border-b-2 transition ${
              activeTab === 'chat'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            💬 채팅 탭 (MVP 제외)
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="bg-white rounded-b-xl shadow-sm p-6 sm:p-8 border-t-0 border border-gray-200">
          {activeTab === 'itinerary' && <ItineraryTab trip={trip} onUpdate={fetchTrip} />}

          {activeTab === 'map' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">여행 장소 지도 및 위치 정보</h3>
                  <p className="text-sm text-gray-500">등록된 모든 장소의 좌표 및 지도 연동 링크입니다.</p>
                </div>
              </div>

              {trip.places.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
                  <p className="text-gray-500 text-sm">등록된 장소가 없어 지도를 표시할 수 없습니다.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {trip.places.map((p, idx) => (
                    <div key={p.id || idx} className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded">
                            Day {p.day} • 순서 {p.visit_order}
                          </span>
                          <span className="text-xs text-gray-400">ID: {p.id}</span>
                        </div>
                        <h4 className="font-bold text-gray-900 text-md mb-1">{p.name}</h4>
                        {p.description && <p className="text-sm text-gray-600 mb-2">{p.description}</p>}
                        <div className="text-xs text-gray-500 space-y-0.5">
                          <div>위도: {p.latitude}</div>
                          <div>경도: {p.longitude}</div>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-gray-200 flex justify-end">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 transition shadow-sm"
                        >
                          구글 지도에서 열기 ↗
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="text-center py-16 bg-gray-50 rounded-xl border border-gray-200">
              <div className="text-4xl mb-3">💬</div>
              <h3 className="text-lg font-bold text-gray-900">AI 채팅 기능 (MVP 범위 제외)</h3>
              <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                현재 버전(MVP)에서는 채팅 탭이 비활성화되어 있습니다. 향후 AI 어시스턴트와 실시간 대화를 통해 일정을 수정할 수 있게 됩니다.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
