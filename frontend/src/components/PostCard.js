import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useToast } from './Toast';
import Avatar from './Avatar';
import { HeartIcon, CommentIcon, ShareIcon, BookmarkIcon, MoreIcon } from './Icons';
import { timeAgo } from '../utils';
import api from '../api';

const BASE = 'http://localhost:8000';

export default function PostCard({ post, onUpdated }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [liked, setLiked] = useState(post.is_liked);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [bookmarked, setBookmarked] = useState(false);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [likeAnim, setLikeAnim] = useState(false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);

  const triggerLikeAnim = useCallback(() => {
    setLikeAnim(true);
    setTimeout(() => setLikeAnim(false), 400);
  }, []);

  const toggleLike = async () => {
    try {
      const res = await api.post(`/posts/${post.id}/like`);
      setLiked(res.data.liked);
      setLikesCount(prev => res.data.liked ? prev + 1 : prev - 1);
      if (res.data.liked) triggerLikeAnim();
    } catch {
      showToast('좋아요 처리 중 오류가 발생했습니다.', 'error');
    }
  };

  const handleDoubleClick = async () => {
    if (!liked) {
      try {
        const res = await api.post(`/posts/${post.id}/like`);
        setLiked(res.data.liked);
        setLikesCount(prev => res.data.liked ? prev + 1 : prev - 1);
      } catch {
        // 무시
      }
    }
    setShowHeartAnim(true);
    setTimeout(() => setShowHeartAnim(false), 850);
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/posts/${post.id}/comments`, { content: comment });
      setComment('');
      onUpdated && onUpdated();
    } catch {
      showToast('댓글 등록에 실패했습니다.', 'error');
    }
    setSubmitting(false);
  };

  const deletePost = async () => {
    if (!window.confirm('게시글을 삭제할까요?')) return;
    try {
      await api.delete(`/posts/${post.id}`);
      onUpdated && onUpdated();
      showToast('게시글이 삭제되었습니다.', 'success');
    } catch {
      showToast('게시글 삭제에 실패했습니다.', 'error');
    }
  };

  return (
    <div className="post-card">
      <div className="post-header">
        <Link to={`/profile/${post.owner.username}`} className="post-header-left">
          <Avatar user={post.owner} size={32} />
          <div className="post-header-info">
            <span className="post-username">{post.owner.username}</span>
          </div>
        </Link>
        {user?.id === post.owner_id ? (
          <button className="post-more-btn" onClick={deletePost} title="삭제">
            <MoreIcon size={20} />
          </button>
        ) : (
          <button className="post-more-btn" title="더보기">
            <MoreIcon size={20} />
          </button>
        )}
      </div>

      <div className="post-image-wrapper" onDoubleClick={handleDoubleClick}>
        <img className="post-image" src={BASE + post.image_url} alt="post" />
        {showHeartAnim && <div className="like-heart-anim">❤️</div>}
      </div>

      <div className="post-actions">
        <div className="post-actions-left">
          <button
            className={`action-btn${likeAnim ? ' liked' : ''}`}
            onClick={toggleLike}
            title="좋아요"
          >
            <HeartIcon filled={liked} size={24} />
          </button>
          <button className="action-btn" onClick={() => navigate(`/post/${post.id}`)} title="댓글">
            <CommentIcon size={24} />
          </button>
          <button className="action-btn" title="공유">
            <ShareIcon size={24} />
          </button>
        </div>
        <button
          className="action-btn"
          onClick={() => setBookmarked(v => !v)}
          title="저장"
        >
          <BookmarkIcon filled={bookmarked} size={24} />
        </button>
      </div>

      <div className="post-likes">좋아요 {likesCount}개</div>

      {post.caption && (
        <div className="post-caption">
          <Link to={`/profile/${post.owner.username}`} className="post-caption-user">{post.owner.username}</Link>
          {' '}{post.caption}
        </div>
      )}

      {post.comments_count > 0 && (
        <div className="post-comments-count" onClick={() => navigate(`/post/${post.id}`)}>
          댓글 {post.comments_count}개 모두 보기
        </div>
      )}

      <div className="post-date">{timeAgo(post.created_at)}</div>

      <form className="comment-input-row" onSubmit={submitComment}>
        <input
          placeholder="댓글 달기..."
          value={comment}
          onChange={e => setComment(e.target.value)}
        />
        <button type="submit" disabled={!comment.trim() || submitting}>게시</button>
      </form>
    </div>
  );
}
