import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.response?.data?.detail || '아이디 또는 비밀번호가 올바르지 않습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-cards">
        <div className="auth-box">
          <div className="auth-logo">Photogram</div>
          <form onSubmit={handleSubmit}>
            <input
              className="auth-input"
              placeholder="아이디"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
            <input
              className="auth-input"
              placeholder="비밀번호"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            {error && <div className="error-msg">{error}</div>}
            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading || !username.trim() || !password.trim()}
            >
              {loading && <span className="loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }}></span>}
              {loading ? '로그인 중...' : '로그인'}
            </button>
          </form>
          <div className="auth-divider">
            <span>또는</span>
          </div>
          <div className="auth-forgot">
            <Link to="#">비밀번호를 잊으셨나요?</Link>
          </div>
        </div>

        <div className="auth-box auth-box-signup">
          <p>계정이 없으신가요? <Link to="/register">가입하기</Link></p>
        </div>

        <div className="auth-app-links">
          <p>앱을 다운로드하세요.</p>
          <div className="auth-store-badges">
            <div className="auth-store-badge">App Store에서 받기</div>
            <div className="auth-store-badge">Google Play에서 받기</div>
          </div>
        </div>
      </div>
    </div>
  );
}
