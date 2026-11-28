'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import {
  DayType,
  AttendanceOptionItem,
  AttendanceMemberItem,
  getDefaultServiceInfo,
  calculateChurchYear,
  snapDateToDayType,
  formatAttendanceReport,
} from '@/lib/attendanceReport';
import { copyToClipboard } from '@/lib/clipboard';

type FilterType = 'ALL' | 'SUBMITTED' | 'UNSUBMITTED';

interface SummaryOption {
  id: number;
  label: string;
  short_label: string;
}

interface GroupSummaryItem {
  group_id: number;
  group_name: string;
  team_name: string | null;
  total_members: number;
  checked_count: number;
  is_submitted: boolean;
  counts_by_option: Record<number, number>;
}

interface SummaryResponse {
  success: boolean;
  service_date: string;
  day_type: DayType;
  options: SummaryOption[];
  groups: GroupSummaryItem[];
}

interface GroupDetailResponse {
  success: boolean;
  group: { id: number; name: string };
  options: AttendanceOptionItem[];
  members: AttendanceMemberItem[];
}

export default function SummaryPage() {
  const defaults = getDefaultServiceInfo();
  const [dayType, setDayType] = useState<DayType>(defaults.dayType);
  const [serviceDate, setServiceDate] = useState<string>(defaults.serviceDate);
  const [filter, setFilter] = useState<FilterType>('ALL');

  const [options, setOptions] = useState<SummaryOption[]>([]);
  const [groups, setGroups] = useState<GroupSummaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // 구역 상세 모달 상태
  const [selectedGroup, setSelectedGroup] = useState<GroupSummaryItem | null>(null);
  const [detailText, setDetailText] = useState('');
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const fetchSummary = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await apiFetch<SummaryResponse>(
        `/api/attendances/summary?service_date=${serviceDate}&day_type=${dayType}`
      );
      setOptions(data.options || []);
      setGroups(data.groups || []);
    } catch (err: any) {
      setError(err.message || '출석 현황을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [serviceDate, dayType]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleDayTypeChange = (nextDayType: DayType) => {
    setDayType(nextDayType);
    setServiceDate(snapDateToDayType(serviceDate, nextDayType));
  };

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) return;
    setServiceDate(snapDateToDayType(nextDate, dayType));
  };

  // 특정 구역 클릭 시 상세 내역(보고서 형태) 조회
  const handleOpenGroupDetail = async (group: GroupSummaryItem) => {
    setSelectedGroup(group);
    setDetailText('');
    setIsCopied(false);
    setIsDetailLoading(true);

    try {
      const data = await apiFetch<GroupDetailResponse>(
        `/api/attendances?service_date=${serviceDate}&day_type=${dayType}&group_id=${group.group_id}`
      );
      const report = formatAttendanceReport({
        yearNumber: String(calculateChurchYear(serviceDate)),
        serviceDate,
        dayType,
        groupName: data.group.name,
        options: data.options,
        members: data.members,
      });
      setDetailText(report);
    } catch (err: any) {
      setDetailText(err.message || '상세 내역을 불러오지 못했습니다.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleCopyDetail = async () => {
    const ok = await copyToClipboard(detailText);
    if (ok) {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } else {
      alert('복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.');
    }
  };

  // 집계 계산
  const totalGroups = groups.length;
  const submittedCount = groups.filter((g) => g.is_submitted).length;
  const unsubmittedCount = totalGroups - submittedCount;
  const totalMembers = groups.reduce((acc, g) => acc + g.total_members, 0);
  const totalChecked = groups.reduce((acc, g) => acc + g.checked_count, 0);

  const filteredGroups = groups.filter((g) => {
    if (filter === 'SUBMITTED') return g.is_submitted;
    if (filter === 'UNSUBMITTED') return !g.is_submitted;
    return true;
  });

  return (
    <div className="flex flex-1 flex-col bg-slate-50 pb-10">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            ←
          </Link>
          <h1 className="text-base font-bold text-slate-900">출석 현황</h1>
        </div>
        <button
          type="button"
          onClick={fetchSummary}
          className="text-xs font-medium text-blue-600"
        >
          새로고침
        </button>
      </header>

      {/* 주일 / 수요 탭 */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => handleDayTypeChange('SUN')}
          className={`py-3 text-sm font-semibold transition ${
            dayType === 'SUN'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          주일예배
        </button>
        <button
          type="button"
          onClick={() => handleDayTypeChange('WED')}
          className={`py-3 text-sm font-semibold transition ${
            dayType === 'WED'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          수요예배
        </button>
      </div>

      <main className="flex-1 space-y-4 p-4">
        {/* 날짜 선택 */}
        <section className="rounded-xl border border-slate-200 bg-white p-3">
          <label className="mb-1 block text-[11px] font-medium text-slate-500">
            조회 날짜
          </label>
          <input
            type="date"
            value={serviceDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-600"
          />
        </section>

        {/* 전체 요약 카드 */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-[11px] text-slate-500">제출 구역</p>
            <p className="mt-1 text-base font-bold text-blue-600">
              {submittedCount} / {totalGroups}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-[11px] text-slate-500">미제출</p>
            <p className="mt-1 text-base font-bold text-red-600">
              {unsubmittedCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-[11px] text-slate-500">체크 인원</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {totalChecked} / {totalMembers}
            </p>
          </div>
        </section>

        {/* 제출 여부 필터 */}
        <div className="flex gap-1.5">
          {[
            { key: 'ALL', label: `전체 (${totalGroups})` },
            { key: 'SUBMITTED', label: `제출완료 (${submittedCount})` },
            { key: 'UNSUBMITTED', label: `미제출 (${unsubmittedCount})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key as FilterType)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filter === item.key
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 구역별 현황 리스트 */}
        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            불러오는 중...
          </div>
        ) : error ? (
          <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-600">
            {error}
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-400">
            표시할 구역이 없습니다.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filteredGroups.map((group) => (
              <li key={group.group_id}>
                <button
                  type="button"
                  onClick={() => handleOpenGroupDetail(group)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900">
                        {group.group_name}구역
                      </span>
                      {group.team_name && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                          {group.team_name}
                        </span>
                      )}
                    </div>

                    {group.is_submitted ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        제출완료 ({group.checked_count}/{group.total_members})
                      </span>
                    ) : (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-600">
                        미제출
                      </span>
                    )}
                  </div>

                  {/* 항목별 인원 요약 칩 */}
                  {group.is_submitted && options.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {options.map((opt) => {
                        const count = group.counts_by_option[opt.id] || 0;
                        if (count === 0) return null;
                        return (
                          <span
                            key={opt.id}
                            className="rounded-md bg-blue-50/80 px-2 py-0.5 text-[11px] font-medium text-blue-700"
                          >
                            {opt.short_label || opt.label} {count}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      {/* 구역 상세 출석 보고서 모달 */}
      {selectedGroup && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {selectedGroup.group_name}구역 상세 출석
              </h2>
              <button
                type="button"
                onClick={() => setSelectedGroup(null)}
                className="text-sm text-slate-400 hover:text-slate-700"
              >
                닫기 ✕
              </button>
            </div>

            {isDetailLoading ? (
              <div className="py-12 text-center text-sm text-slate-400">
                상세 내역 불러오는 중...
              </div>
            ) : (
              <>
                <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800">
                  {detailText}
                </pre>

                <button
                  type="button"
                  onClick={handleCopyDetail}
                  className="mt-4 h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white active:scale-[0.99]"
                >
                  {isCopied ? '✓ 보고서 복사 완료' : '보고서 텍스트 복사'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}