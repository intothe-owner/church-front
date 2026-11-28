'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { fetchMyInfo, UserInfo } from '@/lib/auth';

interface NavItem {
  href: string;
  label: string;
}

const HIDDEN_PATHS = ['/login', '/signup','/setup'];

export default function BottomNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserInfo | null>(null);

  const isHidden = HIDDEN_PATHS.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (isHidden) return;
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    fetchMyInfo()
      .then(setUser)
      .catch(() => setUser(null));
  }, [pathname, isHidden]);

  if (isHidden || !user) return null;

  const hasGroup = user.leadingGroups.length > 0;
  const items: NavItem[] = [{ href: '/', label: '홈' }];

  if (user.role === 'GROUP_LEADER' || (user.role === 'TEAM_LEADER' && hasGroup)) {
    items.push({ href: '/attendance', label: '출석체크' });
    items.push({ href: '/members', label: '구역원' });
  }

  if (user.role === 'TEAM_LEADER') {
    items.push({ href: '/summary', label: '팀 현황' });
  }

  if (user.role === 'ADMIN') {
    items.push({ href: '/summary', label: '전체현황' });
    items.push({ href: '/admin/options', label: '항목관리' });
    items.push({ href: '/admin/manage', label: '회원·구역' });
  }

  return (
    <nav className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white">
      <ul
        className="grid h-14"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex h-full items-center justify-center text-xs font-semibold transition ${
                  isActive
                    ? 'border-t-2 border-blue-600 text-blue-600'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}