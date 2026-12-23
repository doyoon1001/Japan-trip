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
    <div className="min-h-screen bg-gray-100 text-gray-950 flex flex-col md:flex-row">
      {/* Sidebar for Navigation */}
      <aside className="w-full md:w-72 bg-white/80 backdrop-blur-2xl border-r border-gray-200/80 p-6 flex flex-col justify-between shrink-0 shadow-sm z-20">
        <div>
          <div className="flex items-center space-x-3 mb-8">
            <button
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
            <button
              onClick={() => navigate('/')}
              className="w-full flex items-center px-4 py-2.5 rounded-xl text-gray-700 hover:bg-gray-100/80 font-medium text-sm transition"
            >
              <span className="mr-3 text-base">🗺️</span> 내 여행 목록
            </button>
            <div className="flex items-center px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-600 font-semibold text-sm shadow-sm">
              <span className="mr-3 text-base">➕</span> 새 일정 작성 중
            </div>
          </nav>
        </div>

        <div className="pt-6 border-t border-gray-200/60 mt-6">
          <p className="text-xs text-gray-400 leading-relaxed">
            💡 기본 정보를 입력하고 방문할 장소를 추가하여 나만의 맞춤형 여행 일정을 완성하세요.
          </p>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          {/* Header Card */}
          <div className="bg-white/80 backdrop-blur-xl border border-gray-200/80 rounded-3xl p-6 md:p-8 mb-8 shadow-sm">
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight mb-2">새 여행 일정 수동 생성</h2>
            <p className="text-sm text-gray-500">여행의 기본 정보와 방문할 장소들의 좌표 및 순서를 세팅하세요.</p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6 rounded-r-xl">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Form Card */}
          <form onSubmit={handleSubmit} className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-sm p-6 md:p-8 border border-gray-200/80 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1.5">여행 제목 *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 도쿄 3박 4일 미식 및 문화 탐방"
                className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">여행지 *</label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="예: 도쿄, 오사카, 교토"
                  className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">여행 테마</label>
                <input
                  type="text"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="예: 미식, 사찰, 쇼핑"
                  className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">시작일</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">종료일</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-1.5">여행 일수 (Days) *</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm font-semibold text-indigo-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-1.5">일정 개요 / 메모</label>
              <textarea
                rows={3}
                value={itinerary}
                onChange={(e) => setItinerary(e.target.value)}
                placeholder="여행 전반에 대한 메모나 개요를 작성하세요."
                className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition text-sm"
              />
            </div>

            {/* Places Builder Section */}
            <div className="border-t border-gray-200/80 pt-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 tracking-tight">방문 장소 추가</h3>

              <div className="bg-gray-50/80 p-5 rounded-2xl border border-gray-200/80 space-y-4 mb-6 shadow-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">장소명 *</label>
                    <input
                      type="text"
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="예: 센소지"
                      className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">몇 일차 (Day)</label>
                    <input
                      type="number"
                      min={1}
                      max={days}
                      value={pDay}
                      onChange={(e) => setPDay(Number(e.target.value))}
                      className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">방문 순서</label>
                    <input
                      type="number"
                      min={1}
                      value={pVisitOrder}
                      onChange={(e) => setPVisitOrder(Number(e.target.value))}
                      className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-semibold text-indigo-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">위도 (Latitude)</label>
                    <input
                      type="number"
                      step="any"
                      value={pLat}
                      onChange={(e) => setPLat(Number(e.target.value))}
                      className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">경도 (Longitude)</label>
                    <input
                      type="number"
                      step="any"
                      value={pLng}
                      onChange={(e) => setPLng(Number(e.target.value))}
                      className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">설명</label>
                  <input
                    type="text"
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="예: 아사쿠사의 유명한 불교 사찰"
                    className="w-full px-3.5 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddPlace}
                  className="w-full py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 transition shadow-sm active:scale-[0.98]"
                >
                  + 장소 리스트에 추가
                </button>
              </div>

              {places.length > 0 ? (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-800">추가된 장소 목록 ({places.length}개)</h4>
                  {places.map((p, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-white p-4 rounded-2xl border border-gray-200/80 text-sm shadow-sm"
                    >
                      <div>
                        <span className="inline-block px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-md font-bold text-xs mr-2">
                          Day {p.day} (#{p.visit_order})
                        </span>
                        <span className="font-bold text-gray-900">{p.name}</span>
                        {p.description && <span className="text-gray-500 ml-2 text-xs">({p.description})</span>}
                        <div className="text-xs text-gray-400 mt-1">좌표: {p.latitude}, {p.longitude}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePlace(idx)}
                        className="text-red-500 hover:text-red-700 text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-red-50 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200 text-sm text-gray-400">
                  아직 추가된 장소가 없습니다. 위에서 장소를 추가해 주세요.
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-gray-200/80 flex items-center justify-end space-x-4">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-5 py-2.5 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 transition text-sm font-semibold"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition text-sm font-semibold shadow-md disabled:opacity-50 active:scale-[0.98]"
              >
                {submitting ? '저장 중...' : '여행 일정 저장'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
