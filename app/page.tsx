'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchMyInfo, logoutUser, ROLE_LABELS, UserInfo } from '@/lib/auth';

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.replace('/login');
      return;
    }

    fetchMyInfo()
      .then((data) => {
        setUser(data);
        setIsLoading(false);
      })
      .catch(() => {
        localStorage.removeItem('accessToken');
        router.replace('/login');
      });
  }, [router]);

  if (isLoading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-slate-400">로딩 중...</p>
      </main>
    );
  }

  const hasGroup = user.leadingGroups.length > 0;
  const canCheckAttendance =
    user.role === 'GROUP_LEADER' || (user.role === 'TEAM_LEADER' && hasGroup);
  const canViewSummary = user.role === 'ADMIN' || user.role === 'TEAM_LEADER';

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      {/* 상단 헤더 */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
        <h1 className="text-lg font-bold text-slate-900">구역 출석 보고</h1>
        <button
          type="button"
          onClick={() => {
            if (confirm('로그아웃 하시겠습니까?')) logoutUser();
          }}
          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          로그아웃
        </button>
      </header>

      <main className="flex-1 space-y-5 p-4">
        {/* 내 프로필 카드 */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-slate-900">
              {user.name}님
            </span>
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
              {ROLE_LABELS[user.role]}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
            {user.leadingTeams.map((t) => (
              <span
                key={t.id}
                className="rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-700"
              >
                담당팀: {t.name}
              </span>
            ))}
            {user.leadingGroups.map((g) => (
              <span
                key={g.id}
                className="rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-700"
              >
                담당구역: {g.name}구역
              </span>
            ))}
            {user.role !== 'ADMIN' &&
              user.leadingTeams.length === 0 &&
              user.leadingGroups.length === 0 && (
                <span className="text-amber-600">
                  아직 배정된 팀/구역이 없습니다. 임원에게 문의해 주세요.
                </span>
              )}
          </div>
        </section>

        {/* 구역장 / 겸임 팀장 메뉴 */}
        {canCheckAttendance && (
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-semibold text-slate-500">
              내 구역 관리
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/attendance"
                className="flex flex-col justify-between rounded-2xl bg-blue-600 p-4 text-white shadow-xs transition active:scale-[0.98]"
              >
                <span className="text-base font-bold">출석 체크</span>
                <span className="mt-2 text-xs text-blue-100">
                  주일·수요 체크 및 텔레그램 공유
                </span>
              </Link>
              <Link
                href="/members"
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition active:scale-[0.98]"
              >
                <span className="text-base font-bold text-slate-900">
                  구역원 관리
                </span>
                <span className="mt-2 text-xs text-slate-500">
                  구역원 등록·수정·연락처
                </span>
              </Link>
            </div>
          </section>
        )}

        {/* 팀장 / 임원 메뉴 */}
        {canViewSummary && (
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-semibold text-slate-500">
              {user.role === 'ADMIN' ? '전체 현황 및 관리자' : '팀 현황'}
            </h2>
            <div className="space-y-2.5">
              <Link
                href="/summary"
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition active:scale-[0.99]"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {user.role === 'ADMIN' ? '전체 구역 출석 현황' : '팀 출석 현황'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    제출 여부 확인 및 구역별 상세 보고서 조회
                  </p>
                </div>
                <span className="text-slate-400">→</span>
              </Link>

              {user.role === 'ADMIN' && (
                <>
                  <Link
                    href="/admin/options"
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition active:scale-[0.99]"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        출석 항목 관리
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        주일·수요 예배 시간 및 출석 항목 설정
                      </p>
                    </div>
                    <span className="text-slate-400">→</span>
                  </Link>

                  <Link
                    href="/admin/manage"
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition active:scale-[0.99]"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        회원 승인 · 팀 · 구역 관리
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        가입 승인 및 팀장·구역장 배정
                      </p>
                    </div>
                    <span className="text-slate-400">→</span>
                  </Link>
                </>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}