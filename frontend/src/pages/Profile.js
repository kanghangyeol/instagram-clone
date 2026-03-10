import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/Toast';
import Avatar from '../components/Avatar';
import api from '../api';

const BASE = 'http://localhost:8000';

function ProfileSkeleton() {
  return (
    <div>
      <div className="profile-header-skeleton">
        <div className="skeleton skeleton-profile-avatar"></div>
        <div className="skeleton-profile-info">
          <div className="skeleton skeleton-text-sm" style={{ width: '40%', height: 28 }}></div>
          <div style={{ display: 'flex', gap: 40, marginTop: 8 }}>
            <div className="skeleton skeleton-text-sm" style={{ width: 60 }}></div>
            <div className="skeleton skeleton-text-sm" style={{ width: 60 }}></div>
            <div className="skeleton skeleton-text-sm" style={{ width: 60 }}></div>
          </div>
          <div className="skeleton skeleton-text-sm" style={{ width: '70%' }}></div>
        </div>
      </div>
      <div className="profile-grid">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="skeleton" style={{ aspectRatio: '1' }}></div>
        ))}
      </div>
    </div>
  );
}

export default function Profile() {
  const { username } = useParams();
  const { user: me, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [following, setFollowing] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [bio, setBio] = useState('');
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const isMe = me?.username === username;

  const fetchProfile = async () => {
    try {
      const [profileRes, postsRes] = await Promise.all([
        api.get(`/users/${username}`),
        api.get(`/users/${username}/posts`),
      ]);
      setProfile(profileRes.data);
      setPosts(postsRes.data);
      if (!isMe) {
        const followRes = await api.get(`/users/${username}/is-following`);
        setFollowing(followRes.data.following);
      }
    } catch {
      showToast('프로필을 불러오는 데 실패했습니다.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchProfile();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  const toggleFollow = async () => {
    try {
      const res = await api.post(`/users/${username}/follow`);
      setFollowing(res.data.following);
      showToast(res.data.following ? `${username}님을 팔로우했습니다.` : `${username}님을 언팔로우했습니다.`, 'info');
      fetchProfile();
    } catch {
      showToast('팔로우 처리 중 오류가 발생했습니다.', 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const form = new FormData();
      form.append('bio', bio);
      if (profileImageFile) form.append('profile_image', profileImageFile);
      await api.put('/users/me/profile', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshUser();
      setShowEdit(false);
      showToast('프로필이 저장되었습니다!', 'success');
      fetchProfile();
    } catch {
      showToast('프로필 저장에 실패했습니다.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ProfileSkeleton />;
  if (!profile) return <div className="loading">프로필을 찾을 수 없습니다.</div>;

  return (
    <div>
      <div className="profile-header">
        <div className="profile-avatar-wrapper">
          {profile.profile_image ? (
            <div className="profile-avatar-ring">
              <img className="profile-avatar" src={BASE + profile.profile_image} alt={profile.username} />
            </div>
          ) : (
            <div className="profile-avatar-placeholder">{profile.username[0].toUpperCase()}</div>
          )}
        </div>

        <div className="profile-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
            <h2 className="profile-username" style={{ margin: 0 }}>{profile.username}</h2>
            {isMe ? (
              <button
                className="edit-profile-btn"
                onClick={() => { setBio(profile.bio || ''); setShowEdit(true); }}
              >
                프로필 편집
              </button>
            ) : (
              <button
                className={`follow-btn ${following ? 'following' : 'not-following'}`}
                onClick={toggleFollow}
              >
                {following ? '팔로잉' : '팔로우'}
              </button>
            )}
          </div>
          <div className="profile-stats">
            <div className="profile-stat"><strong>{profile.posts_count}</strong><span>게시물</span></div>
            <div className="profile-stat"><strong>{profile.followers_count}</strong><span>팔로워</span></div>
            <div className="profile-stat"><strong>{profile.following_count}</strong><span>팔로잉</span></div>
          </div>
          {profile.bio && <div className="profile-bio">{profile.bio}</div>}
        </div>
      </div>

      <div className="profile-tabs">
        <div className="profile-tab active">
          <span>게시물</span>
        </div>
      </div>

      {posts.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#8e8e8e', marginTop: 40, padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📷</div>
          <div>게시글이 없습니다</div>
        </div>
      ) : (
        <div className="profile-grid">
          {posts.map(post => (
            <div
              key={post.id}
              className="profile-grid-item"
              onClick={() => navigate(`/post/${post.id}`)}
            >
              <img src={BASE + post.image_url} alt="post" />
              <div className="profile-grid-overlay">
                <div className="grid-overlay-stat">
                  <span>❤️</span>
                  <span>{post.likes_count ?? 0}</span>
                </div>
                <div className="grid-overlay-stat">
                  <span>💬</span>
                  <span>{post.comments_count ?? 0}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span>프로필 편집</span>
              <button onClick={() => setShowEdit(false)}>×</button>
            </div>
            <form className="edit-modal-body" onSubmit={saveProfile}>
              <label>소개</label>
              <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="자기소개를 입력하세요" />
              <label>프로필 사진</label>
              <input type="file" accept="image/*" onChange={e => setProfileImageFile(e.target.files[0])} />
              <button className="modal-submit" type="submit" disabled={saving}>
                {saving ? '저장 중...' : '저장'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
