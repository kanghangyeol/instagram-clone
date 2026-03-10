import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import Avatar from './Avatar';
import UploadModal from './UploadModal';
import { HomeIcon, CreateIcon, SearchIcon, LogoutIcon } from './Icons';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUpload, setShowUpload] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const isHome = location.pathname === '/';

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setShowDropdown(false);
    logout();
    navigate('/login');
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="navbar-logo">Photogram</Link>

          <div className="navbar-search-wrap">
            <div className="navbar-search">
              <SearchIcon size={14} />
              <input placeholder="검색" readOnly />
            </div>
          </div>

          <div className="navbar-actions">
            <Link to="/" className={`navbar-icon-btn${isHome ? ' active' : ''}`} title="홈">
              <HomeIcon filled={isHome} size={24} />
            </Link>
            <button className="navbar-icon-btn" onClick={() => setShowUpload(true)} title="만들기">
              <CreateIcon size={24} />
            </button>
            <div className="navbar-profile-wrapper" ref={dropdownRef}>
              <button
                className={`navbar-avatar-btn${showDropdown ? ' active' : ''}`}
                onClick={() => setShowDropdown(v => !v)}
                title="프로필"
              >
                <Avatar user={user} size={24} />
              </button>
              {showDropdown && (
                <div className="navbar-dropdown">
                  <Link
                    to={`/profile/${user?.username}`}
                    className="navbar-dropdown-item"
                    onClick={() => setShowDropdown(false)}
                  >
                    <Avatar user={user} size={18} />
                    <span>프로필</span>
                  </Link>
                  <div className="navbar-dropdown-divider" />
                  <button className="navbar-dropdown-item" onClick={handleLogout}>
                    <LogoutIcon size={18} />
                    <span>로그아웃</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </>
  );
}
