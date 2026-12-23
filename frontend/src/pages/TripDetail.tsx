import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ItineraryTab from '../components/ItineraryTab';
import { MapTab } from '../components/map/MapTab';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { TripDetailSidebar } from '../components/trip/TripDetailSidebar';
import { TripDetailHeader } from '../components/trip/TripDetailHeader';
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

  const fetchTrip = useCallback(async () => {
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
  }, [id]);

  useEffect(() => {
    void fetchTrip();
  }, [fetchTrip]);

  const handleTabChange = (tabName: string) => setSearchParams({ tab: tabName });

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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
        <div className="glass-card p-8 text-center max-w-md w-full">
          <p className="text-red-600 font-semibold mb-6">
            {error || '여행 정보를 찾을 수 없습니다.'}
          </p>
          <button type="button" onClick={() => navigate('/')} className="btn-primary">
            홈으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <WorkspaceLayout
      sidebar={
        <TripDetailSidebar
          trip={trip}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onBack={() => navigate('/')}
          onDelete={handleDeleteTrip}
        />
      }
    >
      <TripDetailHeader trip={trip} />

      <div className="glass-card p-6 md:p-8">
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
    </WorkspaceLayout>
  );
}
