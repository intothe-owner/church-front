'use client';

import { useEffect, useState, useCallback, FormEvent } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { formatPhoneNumber, stripPhoneNumber } from '@/lib/phone';

interface Member {
  id: number;
  name: string;
  phone: string;
  is_active: boolean;
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // 신규 등록 상태
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 인라인 수정 상태
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const fetchMembers = useCallback(async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const data = await apiFetch<Member[]>('/api/members');
      setMembers(data.filter((m) => m.is_active));
    } catch (err: any) {
      setFetchError(err.message || '구역원 목록을 불러오지 못했습니다.');
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleAddMember = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = name.trim();
    const cleanPhone = stripPhoneNumber(phone);

    if (!trimmedName) {
      setFormError('이름을 입력해 주세요.');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError('올바른 연락처를 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await apiFetch<Member>('/api/members', {
        method: 'POST',
        body: JSON.stringify({ name: trimmedName, phone: cleanPhone }),
      });
      setMembers((prev) => [...prev, created]);
      setName('');
      setPhone('');
    } catch (err: any) {
      setFormError(err.message || '구역원 등록에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEdit = (member: Member) => {
    setEditingId(member.id);
    setEditName(member.name);
    setEditPhone(formatPhoneNumber(member.phone));
  };

  const handleUpdateMember = async (id: number) => {
    const trimmedName = editName.trim();
    const cleanPhone = stripPhoneNumber(editPhone);

    if (!trimmedName || cleanPhone.length < 10) {
      alert('이름과 올바른 연락처를 입력해 주세요.');
      return;
    }

    try {
      const updated = await apiFetch<Member>(`/api/members/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: trimmedName, phone: cleanPhone }),
      });
      setMembers((prev) => prev.map((m) => (m.id === id ? updated : m)));
      setEditingId(null);
    } catch (err: any) {
      alert(err.message || '구역원 수정에 실패했습니다.');
    }
  };

  const handleDeleteMember = async (member: Member) => {
    if (!confirm(`'${member.name}' 님을 구역원 목록에서 삭제할까요?`)) return;

    try {
      await apiFetch(`/api/members/${member.id}`, {
        method: 'DELETE',
      });
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
    } catch (err: any) {
      alert(err.message || '구역원 삭제에 실패했습니다.');
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            ←
          </Link>
          <h1 className="text-base font-bold text-slate-900">구역원 관리</h1>
        </div>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
          재적 {members.length}명
        </span>
      </header>

      <main className="flex-1 space-y-4 p-4">
        <form
          onSubmit={handleAddMember}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <p className="mb-3 text-sm font-semibold text-slate-800">
            새 구역원 등록
          </p>
          <div className="space-y-2.5">
            <input
              type="text"
              placeholder="이름 (예: 홍길동)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-base outline-none focus:border-blue-600"
              required
            />
            <input
              type="tel"
              inputMode="numeric"
              placeholder="연락처 (010-0000-0000)"
              value={phone}
              onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
              className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-base outline-none focus:border-blue-600"
              required
            />
          </div>

          {formError && <p className="mt-2 text-xs text-red-600">{formError}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-3 h-11 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition active:scale-[0.99] disabled:bg-slate-400"
          >
            {isSubmitting ? '등록 중...' : '구역원 추가'}
          </button>
        </form>

        <section className="space-y-2">
          <p className="px-1 text-xs font-medium text-slate-500">
            등록된 구역원 목록
          </p>

          {isLoading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              불러오는 중...
            </div>
          ) : fetchError ? (
            <div className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-600">
              {fetchError}
            </div>
          ) : members.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-400">
              등록된 구역원이 없습니다. 위에서 추가해 주세요.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {members.map((member) => (
                <li
                  key={member.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  {editingId === member.id ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="이름"
                          className="h-10 w-28 rounded-lg border border-blue-500 px-2.5 text-base outline-none"
                        />
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={editPhone}
                          onChange={(e) =>
                            setEditPhone(formatPhoneNumber(e.target.value))
                          }
                          placeholder="연락처"
                          className="h-10 flex-1 rounded-lg border border-blue-500 px-2.5 text-base outline-none"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateMember(member.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          저장
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {member.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatPhoneNumber(member.phone)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(member)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(member)}
                            className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600"
                          >
                            삭제
                          </button>
                        </div>
                      </div>

                      {/* 전화하기 / 문자보내기 버튼 */}
                      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5">
                        <a
                          href={`tel:${member.phone}`}
                          className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-700 transition active:scale-[0.98]"
                        >
                          <span>📞</span>
                          <span>전화하기</span>
                        </a>
                        <a
                          href={`sms:${member.phone}`}
                          className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-50 text-xs font-semibold text-blue-700 transition active:scale-[0.98]"
                        >
                          <span>💬</span>
                          <span>문자보내기</span>
                        </a>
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