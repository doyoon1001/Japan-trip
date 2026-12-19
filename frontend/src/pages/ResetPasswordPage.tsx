import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../api/auth';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  // 토큰이 유출되거나 브라우저 히스토리에 남지 않도록 주소창에서 ?token=... 제거
  useEffect(() => {
    if (token && window.history.replaceState) {
      const cleanUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
      window.history.replaceState({ path: cleanUrl }, '', cleanUrl);
    }
  }, [token]);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.');
      return;
    }
    if (password !== confirm) {
      setError('비밀번호가 서로 일치하지 않습니다.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPassword(token, password);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>비밀번호 재설정</h1>
          <p className="auth-error" role="alert">재설정 링크가 올바르지 않습니다. 메일의 링크를 다시 열어 주세요.</p>
          <p className="auth-switch">
            <Link to="/forgot-password">재설정 메일 다시 받기</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>새 비밀번호 설정</h1>
        <p className="auth-subtitle">새로 사용할 비밀번호를 입력해 주세요</p>

        {message ? (
          <>
            <p className="auth-notice" role="status">{message}</p>
            <Link to="/login" className="auth-btn auth-btn-link">로그인하러 가기</Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="password">새 비밀번호</label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="8자 이상"
              />
            </div>

            <div className="field">
              <label htmlFor="confirm">새 비밀번호 확인</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={8}
              />
            </div>

            {error && <p className="auth-error" role="alert">{error}</p>}

            <button type="submit" className="auth-btn" disabled={submitting}>
              {submitting ? '변경 중…' : '비밀번호 변경'}
            </button>
          </form>
        )}

        {!message && (
          <p className="auth-switch">
            <Link to="/forgot-password">재설정 메일 다시 받기</Link>
          </p>
        )}
      </div>
    </div>
  );
}
