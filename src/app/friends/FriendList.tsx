'use client';

import { useState } from 'react';
import FilterPill from '@/components/ui/FilterPill';

export interface Friend {
  id: number;
  name: string;
  avatar: string;
  url: string;
  description: string;
  tags: string[];
}

interface FriendListProps {
  friends: Friend[];
  allTags: string[];
}

function FriendAvatar({ name, avatar, isHovered }: { name: string; avatar: string; isHovered: boolean }) {
  const [imgBroken, setImgBroken] = useState(false);
  const showImage = Boolean(avatar && avatar.trim()) && !imgBroken;

  return (
    <div
      className={`
        w-14 h-14 rounded-full overflow-hidden shrink-0
        border-2 border-gray-200 dark:border-gray-600
        transition-all duration-300
        ${isHovered ? 'border-sky-400 dark:border-sky-400 scale-110' : ''}
      `}
    >
      {showImage ? (
        // 友链头像来自任意好友外部域名，采用原生 img + 失败自动回退首字母徽章
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatar}
          alt={name}
          loading="lazy"
          onError={() => setImgBroken(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center text-white font-bold text-lg select-none">
          {(name.trim().charAt(0) || '?').toUpperCase()}
        </div>
      )}
    </div>
  );
}

export default function FriendList({ friends, allTags }: FriendListProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [filterTag, setFilterTag] = useState<string | null>(null);

  const filtered = filterTag
    ? friends.filter((f) => (f.tags ?? []).includes(filterTag))
    : friends;

  return (
    <>
      {allTags.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          <FilterPill
            label="全部"
            isActive={filterTag === null}
            onClick={() => setFilterTag(null)}
          />
          {allTags.map((tag) => (
            <FilterPill
              key={tag}
              label={tag}
              isActive={filterTag === tag}
              onClick={() => setFilterTag(tag)}
            />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((friend, i) => {
          const isHovered = hoveredId === friend.id;
          return (
            <a
              key={friend.id}
              href={friend.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block group stagger-item"
              style={{ animationDelay: `${i * 0.08}s` }}
              onMouseEnter={() => setHoveredId(friend.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div
                className={`
                  glass-card rounded-3xl p-6 h-full
                  card-lift
                  ${isHovered ? '-translate-y-1' : ''}
                `}
              >
                <div className={`flex items-center gap-4 ${friend.description ? 'mb-4' : ''}`}>
                  <FriendAvatar name={friend.name} avatar={friend.avatar} isHovered={isHovered} />
                  <div className="flex-1 min-w-0">
                    <h3
                      className={`
                        font-semibold text-gray-800 dark:text-gray-200 truncate
                        transition-colors duration-300
                        ${isHovered ? 'text-sky-600 dark:text-sky-400' : ''}
                      `}
                    >
                      {friend.name}
                    </h3>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(friend.tags ?? []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <svg
                    className={`
                      w-5 h-5 text-gray-400 shrink-0
                      transition-all duration-300
                      ${isHovered ? 'text-sky-500 translate-x-1' : 'group-hover:translate-x-0.5'}
                    `}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </div>
                {friend.description && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-3">
                    {friend.description}
                  </p>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </>
  );
}
