'use client';

import { useEffect, useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { formatPhoneNumber, stripPhoneNumber } from '@/lib/phone';

export default function SetupPage() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<{ success: boolean; hasAdmin: boolean }>('/api/auth/check-admin')
      .then((res) => {
        if (res.hasAdmin) {
          setHasAdmin(true);
        }
      })
      .catch((err: any) => {
        setError(err.message || '서버 상태를 확인할 수 없습니다.');
      })
      .finally(() => {
        setIsChecking(false);
      });
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const cleanPhone = stripPhoneNumber(phone);
    if (!name.trim()) {
      setError('이름을 입력해 주세요.');
      return;
    }
    if (cleanPhone.length < 10) {
      setError('올바른 연락처를 입력해 주세요.');
      return;
    }
    if (password.length < 4) {
      setError('비밀번호는 4자 이상 입력해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: cleanPhone,
          password,
        }),
      });

      alert('최초 임원 계정과 기본 출석 항목이 생성되었습니다. 로그인해 주세요.');
      router.replace('/login');
    } catch (err: any) {
      setError(err.message || '초기 설정에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isChecking) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-slate-400">초기 설정 상태 확인 중...</p>
      </main>
    );
  }

  if (hasAdmin) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-bold text-slate-900">
          초기 설정이 이미 완료되었습니다
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          등록된 임원 계정으로 로그인하여 사용해 주세요.
        </p>
        <Link
          href="/login"
          className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white"
        >
          로그인 페이지로 이동
        </Link>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col justify-center px-6 py-10">
      <div className="mb-8">
        <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
          최초 1회 설정
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          최초 임원(관리자) 생성
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          계정 생성 시 주일·수요 기본 출석 항목도 함께 등록됩니다.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="name"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            이름
          </label>
          <input
            id="name"
            type="text"
            placeholder="관리자 이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            required
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            연락처 (로그인 ID)
          </label>
          <input
            id="phone"
            type="tel"
            inputMode="numeric"
            placeholder="010-0000-0000"
            value={phone}
            onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
            className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            required
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            비밀번호
          </label>
          <input
            id="password"
            type="password"
            placeholder="4자 이상 입력"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            required
          />
        </div>

        <div>
          <label
            htmlFor="passwordConfirm"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            비밀번호 확인
          </label>
          <input
            id="passwordConfirm"
            type="password"
            placeholder="비밀번호 재입력"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            required
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-slate-400"
        >
          {isSubmitting ? '생성 중...' : '최초 임원 계정 생성'}
        </button>
      </form>
    </main>
  );
}