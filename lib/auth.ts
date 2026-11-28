import { apiFetch } from './api';

export type UserRole = 'ADMIN' | 'TEAM_LEADER' | 'GROUP_LEADER';

export interface UserInfo {
  id: number;
  name: string;
  phone: string;
  role: UserRole;
  requestedGroupName: string | null;
  leadingTeams: { id: number; name: string }[];
  leadingGroups: { id: number; name: string; teamId: number | null }[];
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: '임원',
  TEAM_LEADER: '팀장',
  GROUP_LEADER: '구역장',
};

export async function fetchMyInfo(): Promise<UserInfo> {
  const res = await apiFetch<{ success: boolean; data: UserInfo }>('/api/auth/info');
  return res.data;
}

export function logoutUser() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('accessToken');
    window.location.replace('/login');
  }
}