'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { formatPhoneNumber, stripPhoneNumber } from '@/lib/phone';

interface LoginResponse {
  success: boolean;
  token: string;
  message?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const cleanPhone = stripPhoneNumber(phone);
    if (cleanPhone.length < 10) {
      setError('올바른 연락처를 입력해 주세요.');
      return;
    }
    if (!password) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiFetch<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, password }),
      });

      localStorage.setItem('accessToken', data.token);
      router.replace('/');
    } catch (err: any) {
      setError(err.message || '연락처 또는 비밀번호를 확인해 주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex flex-1 flex-col justify-center px-6 py-12">
      <div className="mb-10">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          구역 출석 보고
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          등록된 연락처와 비밀번호로 로그인하세요.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="phone"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            연락처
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
            placeholder="비밀번호 입력"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          disabled={isLoading}
          className="mt-2 h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-slate-400"
        >
          {isLoading ? '로그인 중...' : '로그인'}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-slate-500">
        계정이 없으신가요?{' '}
        <Link
          href="/signup"
          className="font-semibold text-blue-600 underline-offset-2 hover:underline"
        >
          회원가입
        </Link>
      </div>
    </main>
  );
}