export interface TripBasicInfoValues {
  title: string;
  destination: string;
  theme: string;
  startDate: string;
  endDate: string;
  days: number;
  itinerary: string;
}

interface TripBasicInfoFieldsProps {
  values: TripBasicInfoValues;
  onChange: <K extends keyof TripBasicInfoValues>(key: K, value: TripBasicInfoValues[K]) => void;
}

export function TripBasicInfoFields({ values, onChange }: TripBasicInfoFieldsProps) {
  return (
    <div className="space-y-6">
      <div>
        <label className="form-label">여행 제목 *</label>
        <input
          type="text"
          required
          value={values.title}
          onChange={(e) => onChange('title', e.target.value)}
          placeholder="예: 도쿄 3박 4일 미식 및 문화 탐방"
          className="form-input"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="form-label">여행지 *</label>
          <input
            type="text"
            required
            value={values.destination}
            onChange={(e) => onChange('destination', e.target.value)}
            placeholder="예: 도쿄, 오사카, 교토"
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">여행 테마</label>
          <input
            type="text"
            value={values.theme}
            onChange={(e) => onChange('theme', e.target.value)}
            placeholder="예: 미식, 사찰, 쇼핑"
            className="form-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="form-label">시작일</label>
          <input
            type="date"
            value={values.startDate}
            onChange={(e) => onChange('startDate', e.target.value)}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">종료일</label>
          <input
            type="date"
            value={values.endDate}
            onChange={(e) => onChange('endDate', e.target.value)}
            className="form-input"
          />
        </div>
        <div>
          <label className="form-label">여행 일수 (Days) *</label>
          <input
            type="number"
            min={1}
            max={30}
            required
            value={values.days}
            onChange={(e) => onChange('days', Number(e.target.value))}
            className="form-input font-semibold text-indigo-600"
          />
        </div>
      </div>

      <div>
        <label className="form-label">일정 개요 / 메모</label>
        <textarea
          rows={3}
          value={values.itinerary}
          onChange={(e) => onChange('itinerary', e.target.value)}
          placeholder="여행 전반에 대한 메모나 개요를 작성하세요."
          className="form-input"
        />
      </div>
    </div>
  );
}
