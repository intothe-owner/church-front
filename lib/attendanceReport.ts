export type DayType = 'SUN' | 'WED';

export interface AttendanceOptionItem {
  id: number;
  label: string;
  short_label: string;
  sort_order: number;
}

export interface AttendanceMemberItem {
  id: number;
  name: string;
  phone: string;
  option_id: number | null;
  memo: string;
}

const CHURCH_BASE_YEAR = 1983; // 2026 -> 43, 2027 -> 44

const formatDateToYMD = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * 날짜(YYYY-MM-DD) 기준 연도(기수) 계산 (2026년 -> 43, 2027년 -> 44)
 */
export const calculateChurchYear = (dateStr: string): number => {
  const year = Number(dateStr.split('-')[0]) || new Date().getFullYear();
  return year - CHURCH_BASE_YEAR;
};

/**
 * 오늘 기준 기본 예배 구분 및 날짜 반환
 * - 수요일이면 오늘(수요예배)
 * - 일요일이면 오늘(주일예배), 그 외 요일이면 다가오는 일요일(주일예배)
 */
export const getDefaultServiceInfo = (): { dayType: DayType; serviceDate: string } => {
  const now = new Date();
  const day = now.getDay(); // 0: 일, 3: 수

  if (day === 3) {
    return { dayType: 'WED', serviceDate: formatDateToYMD(now) };
  }

  const target = new Date(now);
  if (day !== 0) {
    target.setDate(now.getDate() + (7 - day));
  }

  return { dayType: 'SUN', serviceDate: formatDateToYMD(target) };
};

/**
 * 날짜 선택/탭 전환 시 예배 날짜 보정 (월요일~일요일 한 주 기준)
 * - 주일예배(SUN): 해당 주의 일요일 (예: 11/22(일) -> 11/22, 11/23(월)~11/29(일) -> 11/29)
 * - 수요예배(WED): 해당 주의 수요일 (예: 11/23(월)~11/29(일) -> 11/25)
 */
export const snapDateToDayType = (dateStr: string, dayType: DayType): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;

  const date = new Date(y, m - 1, d);
  const currentDay = date.getDay(); // 0(일) ~ 6(토)

  // 월요일 = 0, 화 = 1, 수 = 2, 목 = 3, 금 = 4, 토 = 5, 일요일 = 6
  const mondayBasedDay = (currentDay + 6) % 7;
  const targetDay = dayType === 'SUN' ? 6 : 2;

  date.setDate(date.getDate() - mondayBasedDay + targetDay);
  return formatDateToYMD(date);
};

/**
 * 텔레그램 공유용 출석 보고서 텍스트 생성
 */
export const formatAttendanceReport = ({
  yearNumber,
  serviceDate,
  dayType,
  groupName,
  options,
  members,
}: {
  yearNumber: string;
  serviceDate: string;
  dayType: DayType;
  groupName: string;
  options: AttendanceOptionItem[];
  members: AttendanceMemberItem[];
}): string => {
  const [, monthStr, dayStr] = serviceDate.split('-');
  const month = Number(monthStr);
  const day = Number(dayStr);
  const serviceTitle = dayType === 'SUN' ? '주일예배' : '수요예배';

  const prefix = yearNumber.trim() ? `${yearNumber.trim()}. ` : '';
  const titleLine = `${prefix}${month}.${day}. ${serviceTitle}`;

  const headerLine = ['구역', '재적', ...options.map((o) => o.short_label || o.label)].join('/');

  const counts = options.map(
    (opt) => members.filter((m) => m.option_id === opt.id).length
  );
  const countLine = [groupName, members.length, ...counts].join('/');

  const detailLines = options.map((opt) => {
    const matchedNames = members
      .filter((m) => m.option_id === opt.id)
      .map((m) => (m.memo.trim() ? `${m.name}(${m.memo.trim()})` : m.name));

    const displayLabel = opt.label || opt.short_label;
    return `■ ${displayLabel} : ${matchedNames.join(', ')}`;
  });

  return `${titleLine}\n${headerLine}\n${countLine}\n\n${detailLines.join('\n')}`;
};