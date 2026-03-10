import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다.');
      return;
    }

    setLoading(true);
    try {
      await register(form.username, form.email, form.password);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail) {
        if (detail.includes('username') || detail.includes('already')) {
          setError('이미 사용 중인 아이디입니다.');
        } else if (detail.includes('email')) {
          setError('이미 사용 중인 이메일입니다.');
        } else {
          setError(detail);
        }
      } else if (err.response?.status === 500) {
        setError('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
      } else if (!err.response) {
        setError('서버에 연결할 수 없습니다. 백엔드 서버가 실행 중인지 확인해주세요.');
      } else {
        setError(`가입 실패 (오류 코드: ${err.response?.status})`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-cards">
        <div className="auth-box">
          <div className="auth-logo">Photogram</div>
          <p className="auth-tagline">친구들의 사진과 동영상을 보려면 가입하세요.</p>
          <form onSubmit={handleSubmit}>
            <input
              className="auth-input"
              placeholder="아이디"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
              autoComplete="username"
              required
            />
            <input
              className="auth-input"
              placeholder="이메일"
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
              required
            />
            <input
              className="auth-input"
              placeholder="비밀번호 (6자 이상)"
              type="password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              autoComplete="new-password"
              required
            />
            {error && <div className="error-msg">{error}</div>}
            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading || !form.username.trim() || !form.email.trim() || !form.password.trim()}
            >
              {loading && <span className="loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }}></span>}
              {loading ? '가입 중...' : '가입하기'}
            </button>
          </form>
          <p className="auth-terms">
            가입하면 Photogram의 약관, 데이터 정책 및 쿠키 정책에 동의하게 됩니다.
          </p>
        </div>

        <div className="auth-box auth-box-signup">
          <p>계정이 있으신가요? <Link to="/login">로그인</Link></p>
        </div>
      </div>
    </div>
  );
}
