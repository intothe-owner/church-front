'use client';

import { useEffect, useState, useCallback, FormEvent } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { formatPhoneNumber } from '@/lib/phone';

type TabType = 'USERS' | 'TEAMS' | 'GROUPS';
type UserRole = 'ADMIN' | 'TEAM_LEADER' | 'GROUP_LEADER';

interface SimpleTeam {
  id: number;
  name: string;
}

interface SimpleGroup {
  id: number;
  name: string;
  teamId?: number | null;
}

interface AdminUser {
  id: number;
  name: string;
  phone: string;
  role: UserRole;
  requestedGroupName: string | null;
  isApproved: boolean;
  isActive: boolean;
  leadingTeams: SimpleTeam[];
  leadingGroups: SimpleGroup[];
}

interface AdminTeam {
  id: number;
  name: string;
  leaderId: number | null;
  leader: { id: number; name: string; phone: string } | null;
  groups: { id: number; name: string; leaderId: number | null }[];
}

interface AdminGroup {
  id: number;
  name: string;
  teamId: number | null;
  leaderId: number | null;
  team: { id: number; name: string } | null;
  leader: { id: number; name: string; phone: string; role: UserRole } | null;
}

const ROLE_LABEL: Record<UserRole, string> = {
  ADMIN: '임원',
  TEAM_LEADER: '팀장',
  GROUP_LEADER: '구역장',
};

export default function AdminManagePage() {
  const [activeTab, setActiveTab] = useState<TabType>('USERS');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [groups, setGroups] = useState<AdminGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 회원 승인 시 임시 입력값 (userId -> { role, teamId, groupName })
  const [approveForm, setApproveForm] = useState<
    Record<number, { role: UserRole; teamId: string; groupName: string }>
  >({});

  // 새 팀 생성 폼
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamLeaderId, setNewTeamLeaderId] = useState('');

  // 새 구역 생성 폼
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupTeamId, setNewGroupTeamId] = useState('');
  const [newGroupLeaderId, setNewGroupLeaderId] = useState('');

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [usersRes, teamsRes, groupsRes] = await Promise.all([
        apiFetch<{ data: AdminUser[] }>('/api/admin/users'),
        apiFetch<{ data: AdminTeam[] }>('/api/admin/teams'),
        apiFetch<{ data: AdminGroup[] }>('/api/admin/groups'),
      ]);

      const fetchedUsers = usersRes.data || [];
      setUsers(fetchedUsers);
      setTeams(teamsRes.data || []);
      setGroups(groupsRes.data || []);

      // 대기자 승인 폼 초기값 세팅
      const initialForms: Record<
        number,
        { role: UserRole; teamId: string; groupName: string }
      > = {};
      fetchedUsers.forEach((u) => {
        initialForms[u.id] = {
          role: u.role,
          teamId: '',
          groupName: u.requestedGroupName || '',
        };
      });
      setApproveForm(initialForms);
    } catch (err: any) {
      alert(err.message || '데이터를 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // 승인 완료된 활성 회원 목록 (팀장/구역장 배정 드롭다운용)
  const approvedUsers = users.filter((u) => u.isApproved && u.isActive);
  const pendingCount = users.filter((u) => !u.isApproved).length;

  // 1. 회원 승인 및 구역 매핑
  const handleApproveUser = async (userId: number) => {
    const form = approveForm[userId];
    if (!form) return;

    try {
      await apiFetch(`/api/admin/users/${userId}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({
          isApproved: true,
          role: form.role,
          teamId: form.teamId ? Number(form.teamId) : null,
          groupName: form.groupName.trim() || null,
        }),
      });
      alert('승인 및 배정이 완료되었습니다.');
      fetchAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 2. 회원 활성/비활성 전환
  const handleToggleUserStatus = async (user: AdminUser) => {
    const nextStatus = !user.isActive;
    const actionText = nextStatus ? '활성화' : '비활성화';
    if (!confirm(`'${user.name}' 계정을 ${actionText}할까요?`)) return;

    try {
      await apiFetch(`/api/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextStatus }),
      });
      fetchAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 3. 팀 생성
  const handleCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    try {
      await apiFetch('/api/admin/teams', {
        method: 'POST',
        body: JSON.stringify({
          name: newTeamName.trim(),
          leaderId: newTeamLeaderId ? Number(newTeamLeaderId) : null,
        }),
      });
      setNewTeamName('');
      setNewTeamLeaderId('');
      fetchAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 4. 팀장 변경
  const handleChangeTeamLeader = async (teamId: number, leaderId: string) => {
    try {
      await apiFetch(`/api/admin/teams/${teamId}`, {
        method: 'PUT',
        body: JSON.stringify({ leaderId: leaderId ? Number(leaderId) : null }),
      });
      fetchAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 5. 구역 생성
  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    try {
      await apiFetch('/api/admin/groups', {
        method: 'POST',
        body: JSON.stringify({
          name: newGroupName.trim(),
          teamId: newGroupTeamId ? Number(newGroupTeamId) : null,
          leaderId: newGroupLeaderId ? Number(newGroupLeaderId) : null,
        }),
      });
      setNewGroupName('');
      setNewGroupTeamId('');
      setNewGroupLeaderId('');
      fetchAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 6. 구역 팀/구역장 수정
  const handleUpdateGroup = async (
    groupId: number,
    payload: { teamId?: number | null; leaderId?: number | null }
  ) => {
    try {
      await apiFetch(`/api/admin/groups/${groupId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      fetchAll();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-slate-50 pb-10">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
            ←
          </Link>
          <h1 className="text-base font-bold text-slate-900">
            회원 · 팀 · 구역 관리
          </h1>
        </div>
        <button
          type="button"
          onClick={fetchAll}
          className="text-xs font-medium text-blue-600"
        >
          새로고침
        </button>
      </header>

      {/* 3단 탭 */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setActiveTab('USERS')}
          className={`py-3 text-sm font-semibold transition ${
            activeTab === 'USERS'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          회원 승인
          {pendingCount > 0 && (
            <span className="ml-1 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('TEAMS')}
          className={`py-3 text-sm font-semibold transition ${
            activeTab === 'TEAMS'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          팀 관리 ({teams.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('GROUPS')}
          className={`py-3 text-sm font-semibold transition ${
            activeTab === 'GROUPS'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-slate-500'
          }`}
        >
          구역 관리 ({groups.length})
        </button>
      </div>

      <main className="flex-1 p-4">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            불러오는 중...
          </div>
        ) : (
          <>
            {/* ================= 1. 회원 승인 탭 ================= */}
            {activeTab === 'USERS' && (
              <div className="space-y-3">
                {users.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-400">
                    등록된 회원이 없습니다.
                  </p>
                ) : (
                  users.map((user) => {
                    const form = approveForm[user.id] || {
                      role: user.role,
                      teamId: '',
                      groupName: user.requestedGroupName || '',
                    };

                    return (
                      <div
                        key={user.id}
                        className={`rounded-xl border bg-white p-4 ${
                          !user.isApproved
                            ? 'border-amber-300 ring-1 ring-amber-100'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-slate-900">
                                {user.name}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                {ROLE_LABEL[user.role]}
                              </span>
                              {!user.isApproved ? (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                  승인대기
                                </span>
                              ) : !user.isActive ? (
                                <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
                                  비활성
                                </span>
                              ) : (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                  승인됨
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatPhoneNumber(user.phone)}
                            </p>
                          </div>

                          {user.isApproved && (
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(user)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600"
                            >
                              {user.isActive ? '비활성화' : '활성화'}
                            </button>
                          )}
                        </div>

                        {/* 배정 현황 요약 (승인된 회원) */}
                        {user.isApproved && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs text-slate-600">
                            {user.leadingTeams.map((t) => (
                              <span
                                key={t.id}
                                className="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700"
                              >
                                담당팀: {t.name}
                              </span>
                            ))}
                            {user.leadingGroups.map((g) => (
                              <span
                                key={g.id}
                                className="rounded-md bg-blue-50 px-2 py-0.5 text-blue-700"
                              >
                                담당구역: {g.name}구역
                              </span>
                            ))}
                          </div>
                        )}

                        {/* 승인 대기 회원 처리 폼 */}
                        {!user.isApproved && (
                          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                            <div className="grid grid-cols-2 gap-2">
                              <select
                                value={form.role}
                                onChange={(e) =>
                                  setApproveForm((prev) => ({
                                    ...prev,
                                    [user.id]: {
                                      ...form,
                                      role: e.target.value as UserRole,
                                    },
                                  }))
                                }
                                className="h-10 rounded-lg border border-slate-300 px-2 text-sm outline-none"
                              >
                                <option value="GROUP_LEADER">구역장</option>
                                <option value="TEAM_LEADER">팀장</option>
                                <option value="ADMIN">임원</option>
                              </select>

                              <select
                                value={form.teamId}
                                onChange={(e) =>
                                  setApproveForm((prev) => ({
                                    ...prev,
                                    [user.id]: {
                                      ...form,
                                      teamId: e.target.value,
                                    },
                                  }))
                                }
                                className="h-10 rounded-lg border border-slate-300 px-2 text-sm outline-none"
                              >
                                <option value="">소속 팀 선택(선택)</option>
                                {teams.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {form.role !== 'ADMIN' && (
                              <input
                                type="text"
                                value={form.groupName}
                                onChange={(e) =>
                                  setApproveForm((prev) => ({
                                    ...prev,
                                    [user.id]: {
                                      ...form,
                                      groupName: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="배정 구역명 (예: 211)"
                                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-600"
                              />
                            )}

                            <button
                              type="button"
                              onClick={() => handleApproveUser(user.id)}
                              className="h-10 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white active:scale-[0.99]"
                            >
                              승인 및 배정 완료
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ================= 2. 팀 관리 탭 ================= */}
            {activeTab === 'TEAMS' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleCreateTeam}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <p className="text-sm font-semibold text-slate-800">
                    새 팀 추가
                  </p>
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="팀명 (예: 1팀, 2팀)"
                    className="h-11 w-full rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-600"
                    required
                  />
                  <select
                    value={newTeamLeaderId}
                    onChange={(e) => setNewTeamLeaderId(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none"
                  >
                    <option value="">담당 팀장 선택 (나중에 지정 가능)</option>
                    {approvedUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({ROLE_LABEL[u.role]})
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="h-11 w-full rounded-lg bg-slate-900 text-sm font-semibold text-white"
                  >
                    팀 추가
                  </button>
                </form>

                <ul className="space-y-2.5">
                  {teams.map((team) => (
                    <li
                      key={team.id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {team.name}
                        </span>
                        <select
                          value={team.leaderId || ''}
                          onChange={(e) =>
                            handleChangeTeamLeader(team.id, e.target.value)
                          }
                          className="h-9 rounded-lg border border-slate-300 px-2 text-xs outline-none"
                        >
                          <option value="">팀장 미지정</option>
                          {approvedUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              팀장: {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        소속 구역:{' '}
                        {team.groups.length > 0
                          ? team.groups.map((g) => `${g.name}구역`).join(', ')
                          : '없음'}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ================= 3. 구역 관리 탭 ================= */}
            {activeTab === 'GROUPS' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleCreateGroup}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <p className="text-sm font-semibold text-slate-800">
                    새 구역 추가
                  </p>
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="구역명 (예: 214)"
                    className="h-11 w-full rounded-lg border border-slate-300 px-3 text-base outline-none focus:border-blue-600"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newGroupTeamId}
                      onChange={(e) => setNewGroupTeamId(e.target.value)}
                      className="h-11 rounded-lg border border-slate-300 px-2 text-sm outline-none"
                    >
                      <option value="">소속 팀 선택</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newGroupLeaderId}
                      onChange={(e) => setNewGroupLeaderId(e.target.value)}
                      className="h-11 rounded-lg border border-slate-300 px-2 text-sm outline-none"
                    >
                      <option value="">구역장 선택</option>
                      {approvedUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({ROLE_LABEL[u.role]})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="h-11 w-full rounded-lg bg-slate-900 text-sm font-semibold text-white"
                  >
                    구역 추가
                  </button>
                </form>

                <ul className="space-y-2.5">
                  {groups.map((group) => (
                    <li
                      key={group.id}
                      className="space-y-2 rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">
                          {group.name}구역
                        </span>
                        {group.leader?.role === 'TEAM_LEADER' && (
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            팀장 겸임
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={group.teamId || ''}
                          onChange={(e) =>
                            handleUpdateGroup(group.id, {
                              teamId: e.target.value
                                ? Number(e.target.value)
                                : null,
                            })
                          }
                          className="h-9 rounded-lg border border-slate-300 px-2 text-xs outline-none"
                        >
                          <option value="">팀 미배정</option>
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>

                        <select
                          value={group.leaderId || ''}
                          onChange={(e) =>
                            handleUpdateGroup(group.id, {
                              leaderId: e.target.value
                                ? Number(e.target.value)
                                : null,
                            })
                          }
                          className="h-9 rounded-lg border border-slate-300 px-2 text-xs outline-none"
                        >
                          <option value="">구역장 미지정</option>
                          {approvedUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({ROLE_LABEL[u.role]})
                            </option>
                          ))}
                        </select>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}