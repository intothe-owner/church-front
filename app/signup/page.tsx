'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { formatPhoneNumber, stripPhoneNumber } from '@/lib/phone';

type UserRole = 'GROUP_LEADER' | 'TEAM_LEADER' | 'ADMIN';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'GROUP_LEADER', label: '구역장' },
  { value: 'TEAM_LEADER', label: '팀장' },
  { value: 'ADMIN', label: '임원' },
];

// 3자리 구역번호(예: 211, 232)의 두 번째 자리에서 팀명 추출
const extractTeamFromGroup = (groupValue: string): string | null => {
  const cleaned = groupValue.replace(/구역$/g, '').trim();
  if (/^\d{3}$/.test(cleaned)) {
    return `${cleaned[1]}팀`;
  }
  return null;
};

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('GROUP_LEADER');
  const [teamName, setTeamName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole === 'ADMIN') {
      setTeamName('');
      setGroupName('');
    } else if (nextRole === 'GROUP_LEADER') {
      setTeamName(extractTeamFromGroup(groupName) || '');
    }
  };

  // 구역명 입력 시 3자리 숫자면 두 번째 자리로 팀명 자동 세팅
  const handleGroupNameChange = (value: string) => {
    setGroupName(value);
    const parsedTeam = extractTeamFromGroup(value);
    if (parsedTeam) {
      setTeamName(parsedTeam);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const cleanPhone = stripPhoneNumber(phone);
    const trimmedGroupName = groupName.replace(/구역$/g, '').trim();
    const trimmedTeamName = teamName.trim();

    if (!name.trim()) {
      setError('이름을 입력해 주세요.');
      return;
    }
    if (role === 'TEAM_LEADER' && !trimmedTeamName) {
      setError('담당 팀을 입력해 주세요. (예: 1팀 또는 1)');
      return;
    }
    if (role === 'GROUP_LEADER' && !trimmedGroupName) {
      setError('담당 구역명을 입력해 주세요. (예: 211)');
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

    setIsLoading(true);
    try {
      await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: cleanPhone,
          password,
          role,
          team_name: role === 'ADMIN' ? null : trimmedTeamName || null,
          group_name: role === 'ADMIN' ? null : trimmedGroupName || null,
        }),
      });

      alert('회원가입이 완료되었습니다. 관리자 승인 후 로그인할 수 있습니다.');
      router.replace('/login');
    } catch (err: any) {
      setError(err.message || '회원가입에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const parsedTeamPreview = extractTeamFromGroup(groupName);

  return (
    <main className="flex flex-1 flex-col px-6 py-8">
      <div className="mb-8">
        <Link
          href="/login"
          className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-800"
        >
          ← 로그인으로 돌아가기
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          회원가입
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          임원, 팀장, 구역장 계정을 신청합니다.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            직분 선택
          </label>
          <div className="grid grid-cols-3 gap-2">
            {ROLE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleRoleChange(opt.value)}
                className={`h-11 rounded-xl border text-sm font-medium transition ${
                  role === opt.value
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-300 bg-white text-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 팀장 선택 시: 담당 팀 필수 입력 */}
        {role === 'TEAM_LEADER' && (
          <div>
            <label
              htmlFor="teamName"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              담당 팀
            </label>
            <input
              id="teamName"
              type="text"
              placeholder="예: 1팀 (또는 숫자 1 입력)"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              required
            />
          </div>
        )}

        {/* 구역장(필수) 또는 팀장(겸임 시 선택): 구역명 입력 */}
        {role !== 'ADMIN' && (
          <div>
            <label
              htmlFor="groupName"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              구역명{' '}
              {role === 'TEAM_LEADER' && (
                <span className="font-normal text-slate-400">
                  (구역장 겸임 시 입력)
                </span>
              )}
            </label>
            <input
              id="groupName"
              type="text"
              inputMode="numeric"
              placeholder="예: 211 또는 232"
              value={groupName}
              onChange={(e) => handleGroupNameChange(e.target.value)}
              className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              required={role === 'GROUP_LEADER'}
            />
            {parsedTeamPreview && (
              <p className="mt-1 text-xs text-blue-600">
                구역번호 기준 <strong>{parsedTeamPreview}</strong>으로 자동 인식됩니다.
              </p>
            )}
          </div>
        )}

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
            placeholder="홍길동"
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
          disabled={isLoading}
          className="mt-4 h-12 w-full rounded-xl bg-blue-600 text-base font-semibold text-white transition active:scale-[0.99] disabled:bg-slate-400"
        >
          {isLoading ? '가입 처리 중...' : '회원가입 완료'}
        </button>
      </form>
    </main>
  );
}