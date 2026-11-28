'use client';

import { useEffect, useState, useCallback, FormEvent } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';

type DayType = 'SUN' | 'WED';

interface AttendanceOption {
  id: number;
  day_type: DayType;
  label: string;
  short_label: string;
  sort_order: number;
  is_active: boolean;
}

export default function AdminOptionsPage() {
  const [dayType, setDayType] = useState<DayType>('SUN');
  const [options, setOptions] = useState<AttendanceOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // 새 항목 입력 상태
  const [newLabel, setNewLabel] = useState('');
  const [newShortLabel, setNewShortLabel] = useState('');

  // 인라인 수정 상태
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editShortLabel, setEditShortLabel] = useState('');

  const fetchOptions = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await apiFetch<AttendanceOption[]>(
        `/api/admin/attendance-options?day_type=${dayType}`
      );
      setOptions(data.sort((a, b) => a.sort_order - b.sort_order));
    } catch (err: any) {
      setError(err.message || '출석 항목을 불러오지 못했습니다.');
      setOptions([]);
    } finally {
      setIsLoading(false);
    }
  }, [dayType]);

  useEffect(() => {
    fetchOptions();
    setEditingId(null);
  }, [fetchOptions]);

  const handleAddOption = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    const payload = {
      day_type: dayType,
      label: newLabel.trim(),
      short_label: newShortLabel.trim() || newLabel.trim(),
      sort_order: options.length + 1,
      is_active: true,
    };

    try {
      const created = await apiFetch<AttendanceOption>(
        '/api/admin/attendance-options',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setOptions((prev) => [...prev, created]);
      setNewLabel('');
      setNewShortLabel('');
    } catch (err: any) {
      alert(err.message || '항목 추가에 실패했습니다.');
    }
  };

  const handleMove = (index: number, direction: 'UP' | 'DOWN') => {
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= options.length) return;

    const updated = [...options];
    [updated[index], updated[targetIndex]] = [
      updated[targetIndex],
      updated[index],
    ];
    setOptions(updated.map((item, idx) => ({ ...item, sort_order: idx + 1 })));
  };

  const handleToggleActive = (id: number) => {
    setOptions((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_active: !item.is_active } : item
      )
    );
  };

  const startEdit = (item: AttendanceOption) => {
    setEditingId(item.id);
    setEditLabel(item.label);
    setEditShortLabel(item.short_label);
  };

  const applyEdit = (id: number) => {
    if (!editLabel.trim()) return;
    setOptions((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              label: editLabel.trim(),
              short_label: editShortLabel.trim() || editLabel.trim(),
            }
          : item
      )
    );
    setEditingId(null);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await apiFetch('/api/admin/attendance-options/bulk', {
        method: 'PUT',
        body: JSON.stringify({ day_type: dayType, options }),
      });
      alert('출석 항목 설정이 저장되었습니다.');
      fetchOptions();
    } catch (err: any) {
      alert(err.message || '저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const activePreviewHeader = [
    '구역',
    '재적',
    ...options
      .filter((opt) => opt.is_active)
      .map((opt) => opt.short_label || opt.label),
  ].join('/');

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            ←
          </Link>
          <h1 className="text-base font-bold text-slate-900">출석 항목 관리</h1>
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={isSaving || options.length === 0}
          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white active:scale-95 disabled:bg-slate-400"
        >
          {isSaving ? '저장 중...' : '저장'}
        </button>
      </header>

      <div className="grid grid-cols-2 border-b border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setDayType('SUN')}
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
          onClick={() => setDayType('WED')}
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
        <section className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
          <p className="text-xs font-semibold text-blue-700">
            텔레그램 보고서 헤더 미리보기
          </p>
          <p className="mt-1 break-all font-mono text-xs text-slate-800">
            {activePreviewHeader}
          </p>
        </section>

        <form
          onSubmit={handleAddOption}
          className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
        >
          <p className="mb-2.5 text-xs font-semibold text-slate-600">
            새 항목 추가
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="항목명 (예: 19:30)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-600"
              required
            />
            <input
              type="text"
              placeholder="요약명 (예: 19시반)"
              value={newShortLabel}
              onChange={(e) => setNewShortLabel(e.target.value)}
              className="h-10 w-28 rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              className="h-10 shrink-0 rounded-lg bg-slate-900 px-3.5 text-sm font-semibold text-white active:scale-95"
            >
              추가
            </button>
          </div>
        </form>

        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-medium text-slate-500">
              등록된 항목 ({options.filter((o) => o.is_active).length}개 사용 중)
            </p>
            <p className="text-[11px] text-slate-400">
              변경 후 상단 [저장]을 눌러주세요
            </p>
          </div>

          {isLoading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              불러오는 중...
            </div>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-600">
              {error}
            </div>
          ) : options.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-400">
              등록된 출석 항목이 없습니다. 위에서 항목을 추가해 주세요.
            </div>
          ) : (
            <ul className="space-y-2">
              {options.map((item, idx) => (
                <li
                  key={item.id}
                  className={`rounded-xl border bg-white p-3 transition ${
                    item.is_active
                      ? 'border-slate-200'
                      : 'border-slate-200 bg-slate-100/70 opacity-60'
                  }`}
                >
                  {editingId === item.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        className="h-9 flex-1 rounded-lg border border-blue-500 px-2.5 text-base outline-none"
                        placeholder="항목명"
                      />
                      <input
                        type="text"
                        value={editShortLabel}
                        onChange={(e) => setEditShortLabel(e.target.value)}
                        className="h-9 w-24 rounded-lg border border-blue-500 px-2.5 text-base outline-none"
                        placeholder="요약명"
                      />
                      <button
                        type="button"
                        onClick={() => applyEdit(item.id)}
                        className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white"
                      >
                        확인
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleMove(idx, 'UP')}
                          disabled={idx === 0}
                          className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 disabled:opacity-30"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(idx, 'DOWN')}
                          disabled={idx === options.length - 1}
                          className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 disabled:opacity-30"
                        >
                          ▼
                        </button>
                      </div>

                      <div className="min-w-0 flex-1 pl-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-500">
                          요약: {item.short_label}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                            item.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {item.is_active ? '사용' : '숨김'}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}