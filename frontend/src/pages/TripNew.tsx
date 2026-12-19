import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE, getAuthHeaders } from '../router';
import type { PlaceBase } from '../types/api';

export default function TripNew() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('도쿄');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [days, setDays] = useState(3);
  const [theme, setTheme] = useState('미식 및 관광');
  const [itinerary, setItinerary] = useState('');
  const [places, setPlaces] = useState<PlaceBase[]>([]);

  // Temporary place form state
  const [pName, setPName] = useState('');
  const [pDay, setPDay] = useState(1);
  const [pVisitOrder, setPVisitOrder] = useState(1);
  const [pLat, setPLat] = useState(35.6762);
  const [pLng, setPLng] = useState(139.6503);
  const [pDesc, setPDesc] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddPlace = () => {
    if (!pName.trim()) {
      alert('장소명을 입력해주세요.');
      return;
    }
    const newPlace: PlaceBase = {
      name: pName.trim(),
      day: Number(pDay),
      visit_order: Number(pVisitOrder),
      latitude: Number(pLat),
      longitude: Number(pLng),
      description: pDesc.trim() || null,
    };
    setPlaces([...places, newPlace]);
    // Reset temp place form
    setPName('');
    setPDesc('');
    setPVisitOrder(places.length + 2);
  };

  const handleRemovePlace = (index: number) => {
    setPlaces(places.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('여행 제목을 입력해주세요.');
      return;
    }
    if (!destination.trim()) {
      setError('여행지를 입력해주세요.');
      return;
    }
    if (days < 1) {
      setError('여행 일수는 최소 1일 이상이어야 합니다.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const payload = {
        title: title.trim(),
        destination: destination.trim(),
        start_date: startDate || null,
        end_date: endDate || null,
        days: Number(days),
        theme: theme.trim() || null,
        itinerary: itinerary.trim() || null,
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

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm p-6 sm:p-8 border border-gray-100">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">새 여행 일정 수동 생성</h1>
            <p className="text-sm text-gray-500 mt-1">여행 기본 정보와 방문할 장소들을 입력하세요.</p>
          </div>
          <button
            onClick={() => navigate('/')}
            className="text-sm text-gray-600 hover:text-gray-900 px-3 py-1.5 border border-gray-300 rounded-lg transition"
          >
            ← 목록으로
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">여행 제목 *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 도쿄 3박 4일 미식 및 문화 탐방"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">여행지 *</label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="예: 도쿄, 오사카, 교토"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">여행 테마</label>
              <input
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="예: 미식, 사찰, 쇼핑"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">시작일</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">종료일</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">여행 일수 (Days) *</label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">일정 개요 / 메모</label>
            <textarea
              rows={3}
              value={itinerary}
              onChange={(e) => setItinerary(e.target.value)}
              placeholder="여행 전반에 대한 메모나 개요를 작성하세요."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          {/* Places Builder Section */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">방문 장소 추가</h3>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4 mb-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">장소명 *</label>
                  <input
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="예: 센소지"
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">몇 일차 (Day)</label>
                  <input
                    type="number"
                    min={1}
                    max={days}
                    value={pDay}
                    onChange={(e) => setPDay(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">방문 순서</label>
                  <input
                    type="number"
                    min={1}
                    value={pVisitOrder}
                    onChange={(e) => setPVisitOrder(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">위도 (Latitude)</label>
                  <input
                    type="number"
                    step="any"
                    value={pLat}
                    onChange={(e) => setPLat(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">경도 (Longitude)</label>
                  <input
                    type="number"
                    step="any"
                    value={pLng}
                    onChange={(e) => setPLng(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">설명</label>
                <input
                  type="text"
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  placeholder="예: 아사쿠사의 유명한 불교 사찰"
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                />
              </div>

              <button
                type="button"
                onClick={handleAddPlace}
                className="w-full py-2 bg-gray-800 text-white text-sm font-medium rounded-lg hover:bg-gray-700 transition"
              >
                + 장소 리스트에 추가
              </button>
            </div>

            {places.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-gray-700">추가된 장소 ({places.length}개)</h4>
                {places.map((p, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-white p-3 rounded-lg border border-gray-200 text-sm shadow-sm"
                  >
                    <div>
                      <span className="font-bold text-indigo-600 mr-2">Day {p.day} (#{p.visit_order})</span>
                      <span className="font-semibold text-gray-900">{p.name}</span>
                      {p.description && <span className="text-gray-500 ml-2 text-xs">({p.description})</span>}
                      <div className="text-xs text-gray-400 mt-0.5">좌표: {p.latitude}, {p.longitude}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePlace(idx)}
                      className="text-red-500 hover:text-red-700 text-xs font-medium px-2 py-1"
                    >
                      삭제
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">아직 추가된 장소가 없습니다.</p>
            )}
          </div>

          <div className="pt-4 flex items-center justify-end space-x-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition text-sm font-medium"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium shadow disabled:opacity-50"
            >
              {submitting ? '저장 중...' : '여행 일정 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
