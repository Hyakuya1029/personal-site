'use client';

import { useApiData } from '@/hooks/useApiData';
import FriendList, { type Friend } from './FriendList';
import SiteFriendCard from './SiteFriendCard';
import ApplyForm from './ApplyForm';

export default function FriendsContent() {
  const { data, loading, error } = useApiData<Friend[]>('/api/friends');
  const friends = data ?? [];

  const allTags = Array.from(new Set(friends.flatMap((f) => f.tags ?? [])));

  return (
    <>
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 animate-pulse space-y-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gray-200 dark:bg-gray-700 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24" />
                  <div className="h-3 bg-gray-200/70 dark:bg-gray-700/70 rounded w-16" />
                </div>
              </div>
              <div className="h-3.5 bg-gray-200/80 dark:bg-gray-700/80 rounded w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <p className="text-center text-gray-400 dark:text-gray-500 text-sm py-8">
          友链加载失败，请刷新页面重试
        </p>
      ) : friends.length > 0 ? (
        <FriendList friends={friends} allTags={allTags} />
      ) : (
        <p className="text-center text-gray-400 dark:text-gray-500 text-sm py-8">
          还没有友链，来成为第一个吧
        </p>
      )}

      <SiteFriendCard />
      <ApplyForm />
    </>
  );
}
