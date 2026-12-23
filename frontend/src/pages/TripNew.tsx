import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE, getAuthHeaders } from '../router';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import {
  TripBasicInfoFields,
  type TripBasicInfoValues,
} from '../components/trip/TripBasicInfoFields';
import { PlaceManager } from '../components/trip/PlaceManager';
import type { PlaceBase } from '../types/api';

const INITIAL_FORM: TripBasicInfoValues = {
  title: '',
  destination: '도쿄',
  startDate: '',
  endDate: '',
  days: 3,
  theme: '미식 및 관광',
  itinerary: '',
};

export default function TripNew() {
  const navigate = useNavigate();
  const [form, setForm] = useState<TripBasicInfoValues>(INITIAL_FORM);
  const [places, setPlaces] = useState<PlaceBase[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFieldChange = <K extends keyof TripBasicInfoValues>(
    key: K,
    value: TripBasicInfoValues[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddPlace = (place: PlaceBase) => {
    setPlaces((prev) => [...prev, place]);
  };

  const handleRemovePlace = (index: number) => {
    setPlaces((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('여행 제목을 입력해주세요.');
      return;
    }
    if (!form.destination.trim()) {
      setError('여행지를 입력해주세요.');
      return;
    }
    if (form.days < 1) {
      setError('여행 일수는 최소 1일 이상이어야 합니다.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const payload = {
        title: form.title.trim(),
        destination: form.destination.trim(),
        start_date: form.startDate || null,
        end_date: form.endDate || null,
        days: Number(form.days),
        theme: form.theme.trim() || null,
        itinerary: form.itinerary.trim() || null,
        places,
      };

      const res = await fetch(`${API_BASE}/trips`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        let msg = body.detail || `일정 생성 실패 (${res.status})`;
        if (Array.isArray(body.detail)) {
          msg = body.detail.map((d: any) => `${d.loc.join('.')}: ${d.msg}`).join(', ');
        }
        throw new Error(msg);
      }

      const created = await res.json();
      navigate(`/trips/${created.id}`);
    } catch (err: any) {
      setError(err.message || '오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const sidebar = (
    <>
      <div>
        <div className="flex items-center space-x-3 mb-8">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
            title="홈으로"
          >
            ←
          </button>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 tracking-tight">새 여행 만들기</h1>
            <p className="text-xs text-gray-500 font-medium">수동 일정 생성 마법사</p>
          </div>
        </div>

        <nav className="space-y-1.5">
          <button type="button" onClick={() => navigate('/')} className="nav-item">
            <span className="mr-3 text-base">🗺️</span> 내 여행 목록
          </button>
          <div className="nav-item-active">
            <span className="mr-3 text-base">➕</span> 새 일정 작성 중
          </div>
        </nav>
      </div>

      <div className="pt-6 border-t border-gray-200/60 mt-6">
        <p className="text-xs text-gray-400 leading-relaxed">
          💡 기본 정보를 입력하고 방문할 장소를 추가하여 나만의 맞춤형 여행 일정을 완성하세요.
        </p>
      </div>
    </>
  );

  return (
    <WorkspaceLayout sidebar={sidebar} maxWidthClass="max-w-4xl">
      <div className="glass-card p-6 md:p-8 mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
          새 여행 일정 수동 생성
        </h2>
        <p className="text-sm text-gray-500">
          여행의 기본 정보와 방문할 장소들의 좌표 및 순서를 세팅하세요.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-xl">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-card p-6 md:p-8 space-y-6">
        <TripBasicInfoFields values={form} onChange={handleFieldChange} />

        <PlaceManager
          places={places}
          days={form.days}
          onAdd={handleAddPlace}
          onDelete={handleRemovePlace}
        />

        <div className="pt-6 border-t border-gray-200/80 flex items-center justify-end space-x-4">
          <button type="button" onClick={() => navigate('/')} className="btn-secondary">
            취소
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? '저장 중...' : '여행 일정 저장'}
          </button>
        </div>
      </form>
    </WorkspaceLayout>
  );
}
