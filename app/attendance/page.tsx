'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import {
  DayType,
  AttendanceOptionItem,
  AttendanceMemberItem,
  getDefaultServiceInfo,
  calculateWeekNumber,
  snapDateToDayType,
  getDateByWeekNumber,
  formatAttendanceReport,
} from '@/lib/attendanceReport';

interface AttendanceResponse {
  success: boolean;
  group: { id: number; name: string };
  options: AttendanceOptionItem[];
  members: AttendanceMemberItem[];
}

export default function AttendancePage() {
  const defaults = getDefaultServiceInfo();
  const [dayType, setDayType] = useState<DayType>(defaults.dayType);
  const [serviceDate, setServiceDate] = useState<string>(defaults.serviceDate);
  const [weekNumber, setWeekNumber] = useState<string>(
    String(calculateWeekNumber(defaults.serviceDate))
  );

  const [groupId, setGroupId] = useState<number | null>(null);
  const [groupName, setGroupName] = useState<string>('');
  const [options, setOptions] = useState<AttendanceOptionItem[]>([]);
  const [members, setMembers] = useState<AttendanceMemberItem[]>([]);
  const [openMemoIds, setOpenMemoIds] = useState<Record<number, boolean>>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // 보고서 모달 상태
  const [reportText, setReportText] = useState('');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const fetchAttendanceData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await apiFetch<AttendanceResponse>(
        `/api/attendances?service_date=${serviceDate}&day_type=${dayType}`
      );
      setGroupId(data.group.id);
      setGroupName(data.group.name);
      setOptions(data.options || []);
      setMembers(data.members || []);

      const memoMap: Record<number, boolean> = {};
      (data.members || []).forEach((m) => {
        if (m.memo) memoMap[m.id] = true;
      });
      setOpenMemoIds(memoMap);
    } catch (err: any) {
      setError(err.message || '출석 정보를 불러오지 못했습니다.');
      setOptions([]);
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  }, [serviceDate, dayType]);

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  const handleDateChange = (nextDate: string) => {
   if (!nextDate) return;
    const snapped = snapDateToDayType(nextDate, dayType);
    setServiceDate(snapped);
    setWeekNumber(String(calculateWeekNumber(snapped)));
  };

  const handleSelectOption = (memberId: number, option: AttendanceOptionItem) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, option_id: option.id } : m))
    );

    if (/대체|결석/.test(option.label) || /대체|결석/.test(option.short_label)) {
      setOpenMemoIds((prev) => ({ ...prev, [memberId]: true }));
    }
  };

  const handleMemoChange = (memberId: number, value: string) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, memo: value } : m))
    );
  };

  const handleSaveAndPreview = async () => {
    const checkedRecords = members.filter((m) => m.option_id !== null);
    if (checkedRecords.length === 0) {
      alert('최소 1명 이상의 출석을 체크해 주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await apiFetch('/api/attendances/bulk', {
        method: 'POST',
        body: JSON.stringify({
          group_id: groupId,
          service_date: serviceDate,
          day_type: dayType,
          records: checkedRecords.map((m) => ({
            member_id: m.id,
            option_id: m.option_id,
            memo: m.memo,
          })),
        }),
      });

      const generated = formatAttendanceReport({
        weekNumber,
        serviceDate,
        dayType,
        groupName,
        options,
        members,
      });
      setReportText(generated);
      setIsCopied(false);
      setIsReportOpen(true);
    } catch (err: any) {
      alert(err.message || '출석 저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      alert('복사에 실패했습니다. 텍스트를 직접 선택해 복사해 주세요.');
    }
  };

  const handleShareTelegram = () => {
    const telegramUrl = `https://t.me/share/url?url=%20&text=${encodeURIComponent(
      reportText
    )}`;
    window.open(telegramUrl, '_blank', 'noopener,noreferrer');
  };
  // 주일/수요 탭 변경 시: 현재 날짜가 속한 주의 일요일 또는 수요일로 자동 이동
  const handleDayTypeChange = (nextDayType: DayType) => {
    setDayType(nextDayType);
    const snapped = snapDateToDayType(serviceDate, nextDayType);
    setServiceDate(snapped);
    setWeekNumber(String(calculateWeekNumber(snapped)));
  };


  // 주차 번호 입력 시: 해당 주차의 일요일(주일) 또는 수요일(수요) 날짜로 자동 변경
  const handleWeekNumberChange = (value: string) => {
    const numeric = value.replace(/[^0-9]/g, '').slice(0, 2);
    setWeekNumber(numeric);

    const parsedWeek = Number(numeric);
    if (parsedWeek >= 1 && parsedWeek <= 53) {
      const currentYear = Number(serviceDate.split('-')[0]) || new Date().getFullYear();
      const nextDate = getDateByWeekNumber(currentYear, parsedWeek, dayType);
      setServiceDate(nextDate);
    }
  };
  const checkedCount = members.filter((m) => m.option_id !== null).length;

  return (
    <div className="flex flex-1 flex-col bg-slate-50 pb-24">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            ←
          </Link>
          <h1 className="text-base font-bold text-slate-900">출석 체크</h1>
        </div>
        {groupName && (
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {groupName}구역
          </span>
        )}
      </header>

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
        <section className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex-1">
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              예배 날짜
            </label>
            <input
              type="date"
              value={serviceDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <div className="w-20">
            <label className="mb-1 block text-[11px] font-medium text-slate-500">
              주차 번호
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={weekNumber}
              onChange={(e) => setWeekNumber(e.target.value)}
              placeholder="43"
              className="h-10 w-full rounded-lg border border-slate-300 px-2.5 text-center text-sm outline-none focus:border-blue-600"
            />
          </div>
        </section>

        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-medium text-slate-600">
            체크 현황:{' '}
            <strong className="text-blue-600">{checkedCount}</strong> /{' '}
            {members.length}명
          </p>
          {checkedCount < members.length && (
            <p className="text-[11px] text-amber-600">
              미체크 {members.length - checkedCount}명
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            불러오는 중...
          </div>
        ) : error ? (
          <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-600">
            {error}
          </div>
        ) : options.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-400">
            설정된 출석 항목이 없습니다. 임원(관리자)에게 문의해 주세요.
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-400">
            등록된 구역원이 없습니다.
            <div className="mt-2">
              <Link
                href="/members"
                className="font-semibold text-blue-600 underline"
              >
                구역원 먼저 등록하기
              </Link>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {members.map((member) => {
              const selectedOption = options.find(
                (o) => o.id === member.option_id
              );
              const isMemoOpen = Boolean(openMemoIds[member.id]);

              return (
                <li
                  key={member.id}
                  className={`rounded-xl border bg-white p-3.5 transition ${
                    member.option_id ? 'border-blue-200' : 'border-slate-200'
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {member.name}
                      </span>
                      {selectedOption ? (
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          {selectedOption.short_label || selectedOption.label}
                        </span>
                      ) : (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-400">
                          미선택
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenMemoIds((prev) => ({
                          ...prev,
                          [member.id]: !prev[member.id],
                        }))
                      }
                      className="text-xs font-medium text-slate-500 hover:text-blue-600"
                    >
                      {isMemoOpen ? '사유 닫기' : '+ 사유'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {options.map((opt) => {
                      const isSelected = member.option_id === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(member.id, opt)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition active:scale-95 ${
                            isSelected
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {opt.short_label || opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {isMemoOpen && (
                    <input
                      type="text"
                      value={member.memo}
                      onChange={(e) =>
                        handleMemoChange(member.id, e.target.value)
                      }
                      placeholder="사유 입력 (예: 타지 직장, 믿음연약)"
                      className="mt-2.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-600"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>

      {/* BottomNav(h-14) 위에 고정 배치 */}
      <div className="fixed bottom-14 left-1/2 z-10 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white p-3">
        <button
          type="button"
          onClick={handleSaveAndPreview}
          disabled={isSaving || members.length === 0 || options.length === 0}
          className="h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-slate-400"
        >
          {isSaving ? '저장 중...' : '출석 저장 및 텔레그램 보고서 생성'}
        </button>
      </div>

      {isReportOpen && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                출석 보고서 미리보기
              </h2>
              <button
                type="button"
                onClick={() => setIsReportOpen(false)}
                className="text-sm text-slate-400 hover:text-slate-700"
              >
                닫기 ✕
              </button>
            </div>

            <textarea
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              rows={12}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-sm leading-relaxed text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
            />

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyReport}
                className="h-12 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 active:scale-95"
              >
                {isCopied ? '✓ 복사 완료' : '텍스트 복사'}
              </button>
              <button
                type="button"
                onClick={handleShareTelegram}
                className="h-12 rounded-xl bg-[#229ED9] text-sm font-semibold text-white active:scale-95"
              >
                텔레그램 공유
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}