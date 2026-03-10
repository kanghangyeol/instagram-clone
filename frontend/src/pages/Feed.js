import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PostCard from '../components/PostCard';
import Avatar from '../components/Avatar';
import { useAuth } from '../AuthContext';
import api from '../api';

function PostSkeleton() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-header">
        <div className="skeleton skeleton-avatar"></div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="skeleton skeleton-text-sm" style={{ width: '40%' }}></div>
          <div className="skeleton skeleton-text-sm" style={{ width: '25%' }}></div>
        </div>
      </div>
      <div className="skeleton skeleton-image"></div>
      <div className="skeleton-actions">
        <div className="skeleton skeleton-text-sm" style={{ width: '30%' }}></div>
        <div className="skeleton skeleton-text-sm" style={{ width: '60%' }}></div>
        <div className="skeleton skeleton-text-sm" style={{ width: '20%' }}></div>
      </div>
    </div>
  );
}

function FeedSidebar({ me }) {
  const [suggestions, setSuggestions] = useState([]);
  const [followed, setFollowed] = useState({});

  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const res = await api.get('/posts');
        const seen = new Set();
        const users = [];
        for (const post of res.data) {
          if (post.owner.username !== me?.username && !seen.has(post.owner.username)) {
            seen.add(post.owner.username);
            users.push(post.owner);
            if (users.length >= 5) break;
          }
        }
        setSuggestions(users);
      } catch {
        // 무시
      }
    };
    fetchSuggestions();
  }, [me]);

  const handleFollow = async (username) => {
    try {
      const res = await api.post(`/users/${username}/follow`);
      setFollowed(prev => ({ ...prev, [username]: res.data.following }));
    } catch {
      // 무시
    }
  };

  return (
    <div className="feed-sidebar">
      <div className="sidebar-user">
        <Link to={`/profile/${me?.username}`} className="sidebar-user-avatar">
          <Avatar user={me} size={56} />
        </Link>
        <div className="sidebar-user-info">
          <Link to={`/profile/${me?.username}`} className="sidebar-username">{me?.username}</Link>
          {me?.bio && <span className="sidebar-bio">{me.bio}</span>}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="sidebar-suggestions">
          <div className="sidebar-suggestions-header">
            <span>회원님을 위한 추천</span>
            <button>모두 보기</button>
          </div>
          {suggestions.map(u => (
            <div className="sidebar-suggestion-item" key={u.username}>
              <Link to={`/profile/${u.username}`} className="sidebar-suggestion-avatar">
                <Avatar user={u} size={32} />
              </Link>
              <div className="sidebar-suggestion-info">
                <Link to={`/profile/${u.username}`} className="sidebar-suggestion-name">{u.username}</Link>
                <span className="sidebar-suggestion-sub">회원님을 위한 추천</span>
              </div>
              <button
                className={`sidebar-follow-btn${followed[u.username] ? ' following' : ''}`}
                onClick={() => handleFollow(u.username)}
              >
                {followed[u.username] ? '팔로잉' : '팔로우'}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="sidebar-footer">
        <div className="sidebar-footer-links">
          <a href="#">소개</a>
          <a href="#">도움말</a>
          <a href="#">개인정보처리방침</a>
          <a href="#">약관</a>
          <a href="#">위치</a>
          <a href="#">언어</a>
        </div>
        <p>© 2024 PHOTOGRAM</p>
      </div>
    </div>
  );
}

export default function Feed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/posts');
      setPosts(res.data);
    } catch (e) {
      if (!e.response) {
        setError('서버에 연결할 수 없습니다. 백엔드 서버가 실행 중인지 확인해주세요.');
      } else {
        setError('게시글을 불러오는 데 실패했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const feedContent = () => {
    if (loading) {
      return (
        <div className="feed">
          <PostSkeleton />
          <PostSkeleton />
          <PostSkeleton />
        </div>
      );
    }

    if (error) {
      return (
        <div className="feed">
          <div className="feed-error">
            <div className="feed-error-icon">⚠️</div>
            <h3>연결 오류</h3>
            <p>{error}</p>
            <button className="refresh-btn" onClick={fetchPosts}>다시 시도</button>
          </div>
        </div>
      );
    }

    if (posts.length === 0) {
      return (
        <div className="feed">
          <div className="feed-empty">
            <div className="feed-empty-icon">📷</div>
            <h3>아직 게시글이 없습니다</h3>
            <p>첫 번째 게시글을 올려보세요!</p>
          </div>
        </div>
      );
    }

    return (
      <div className="feed">
        {posts.map(post => (
          <PostCard key={post.id} post={post} onUpdated={fetchPosts} />
        ))}
      </div>
    );
  };

  return (
    <div className="feed-layout">
      <div className="feed-column">
        {feedContent()}
      </div>
      <FeedSidebar me={user} />
    </div>
  );
}
