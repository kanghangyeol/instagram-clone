import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from '../components/Toast';
import Avatar from '../components/Avatar';
import { HeartIcon, BookmarkIcon, ShareIcon, CommentIcon } from '../components/Icons';
import { timeAgo } from '../utils';
import api from '../api';

const BASE = 'http://localhost:8000';

export default function PostDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [comment, setComment] = useState('');
  const [likeAnim, setLikeAnim] = useState(false);

  const fetchData = async () => {
    try {
      const [postRes, commentsRes] = await Promise.all([
        api.get(`/posts/${id}`),
        api.get(`/posts/${id}/comments`),
      ]);
      setPost(postRes.data);
      setLiked(postRes.data.is_liked);
      setLikesCount(postRes.data.likes_count);
      setComments(commentsRes.data);
    } catch {
      showToast('게시글을 불러오는 데 실패했습니다.', 'error');
    }
  };

  useEffect(() => {
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggleLike = async () => {
    try {
      const res = await api.post(`/posts/${id}/like`);
      setLiked(res.data.liked);
      setLikesCount(prev => res.data.liked ? prev + 1 : prev - 1);
      if (res.data.liked) {
        setLikeAnim(true);
        setTimeout(() => setLikeAnim(false), 400);
      }
    } catch {
      showToast('좋아요 처리 중 오류가 발생했습니다.', 'error');
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      await api.post(`/posts/${id}/comments`, { content: comment });
      setComment('');
      fetchData();
    } catch {
      showToast('댓글 등록에 실패했습니다.', 'error');
    }
  };

  const deleteComment = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      fetchData();
    } catch {
      showToast('댓글 삭제에 실패했습니다.', 'error');
    }
  };

  if (!post) return <div className="loading"><span className="loading-spinner"></span>로딩중...</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← 뒤로
      </button>
      <div className="post-detail">
        <div className="post-detail-image">
          <img src={BASE + post.image_url} alt="post" />
        </div>
        <div className="post-detail-right">
          <div className="post-header" style={{ borderBottom: '1px solid #efefef' }}>
            <Link to={`/profile/${post.owner.username}`} className="post-header-left">
              <Avatar user={post.owner} size={32} />
              <span className="post-username">{post.owner.username}</span>
            </Link>
          </div>

          <div className="post-detail-comments">
            {post.caption && (
              <div className="comment-item">
                <Avatar user={post.owner} size={32} />
                <div>
                  <div className="comment-text">
                    <Link to={`/profile/${post.owner.username}`} className="comment-username">{post.owner.username}</Link>
                    {' '}{post.caption}
                  </div>
                  <div className="comment-time">{timeAgo(post.created_at)}</div>
                </div>
              </div>
            )}
            {comments.map(c => (
              <div className="comment-item" key={c.id}>
                <Avatar user={c.user} size={32} />
                <div style={{ flex: 1 }}>
                  <div className="comment-text">
                    <Link to={`/profile/${c.user.username}`} className="comment-username">{c.user.username}</Link>
                    {' '}{c.content}
                  </div>
                  <div className="comment-time">{timeAgo(c.created_at)}</div>
                </div>
                {user?.id === c.user_id && (
                  <button className="delete-comment-btn" onClick={() => deleteComment(c.id)}>삭제</button>
                )}
              </div>
            ))}
          </div>

          <div className="post-detail-actions">
            <div className="post-actions">
              <div className="post-actions-left">
                <button
                  className={`action-btn${likeAnim ? ' liked' : ''}`}
                  onClick={toggleLike}
                  title="좋아요"
                >
                  <HeartIcon filled={liked} size={24} />
                </button>
                <button className="action-btn" title="댓글">
                  <CommentIcon size={24} />
                </button>
                <button className="action-btn" title="공유">
                  <ShareIcon size={24} />
                </button>
              </div>
              <button className="action-btn" onClick={() => setBookmarked(v => !v)} title="저장">
                <BookmarkIcon filled={bookmarked} size={24} />
              </button>
            </div>
            <div className="post-likes">좋아요 {likesCount}개</div>
            <div className="post-date">{timeAgo(post.created_at)}</div>
          </div>

          <form className="comment-input-row" onSubmit={submitComment}>
            <input
              placeholder="댓글 달기..."
              value={comment}
              onChange={e => setComment(e.target.value)}
            />
            <button type="submit" disabled={!comment.trim()}>게시</button>
          </form>
        </div>
      </div>
    </div>
  );
}
