import React from 'react';

const BASE = 'http://localhost:8000';

export default function Avatar({ user, size = 32 }) {
  if (user && user.profile_image) {
    return (
      <img
        className="avatar"
        src={BASE + user.profile_image}
        alt={user.username}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className="avatar-placeholder"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {user ? user.username[0].toUpperCase() : '?'}
    </div>
  );
}
