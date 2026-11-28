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

const formatDateToYMD = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * 오늘 기준 기본 예배 구분 및 날짜 반환
 * - 수요일이면 수요예배, 그 외에는 이번 주 주일예배(일요일)
 */
export const getDefaultServiceInfo = (): { dayType: DayType; serviceDate: string } => {
  const now = new Date();
  const day = now.getDay(); // 0: 일, 3: 수
  const dayType: DayType = day === 3 ? 'WED' : 'SUN';
  const todayStr = formatDateToYMD(now);

  return {
    dayType,
    serviceDate: snapDateToDayType(todayStr, dayType),
  };
};

/**
 * 선택한 날짜가 속한 주(일~토)의 일요일(SUN) 또는 수요일(WED) 날짜 반환
 */
export const snapDateToDayType = (dateStr: string, dayType: DayType): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;

  const date = new Date(y, m - 1, d);
  const currentDay = date.getDay(); // 0(일) ~ 6(토)
  const targetDay = dayType === 'SUN' ? 0 : 3;

  date.setDate(date.getDate() - currentDay + targetDay);
  return formatDateToYMD(date);
};

/**
 * 날짜(YYYY-MM-DD) 기준 연중 주차 계산 (일요일 시작 기준)
 */
export const calculateWeekNumber = (dateStr: string): number => {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 1;

  const date = new Date(y, m - 1, d);
  const startOfYear = new Date(y, 0, 1);
  const diffDays = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000);
  return Math.ceil((diffDays + startOfYear.getDay() + 1) / 7);
};

/**
 * 연도와 주차 번호, 예배 구분(SUN/WED)으로 해당 주의 일요일 또는 수요일 날짜 계산
 */
export const getDateByWeekNumber = (
  year: number,
  weekNumber: number,
  dayType: DayType
): string => {
  const startOfYear = new Date(year, 0, 1);
  const firstSundayOffset = -startOfYear.getDay(); // 1월 1일이 속한 주의 일요일
  const dayOffset = dayType === 'SUN' ? 0 : 3;     // 일요일(0) / 수요일(+3)

  const targetDate = new Date(
    year,
    0,
    1 + firstSundayOffset + (weekNumber - 1) * 7 + dayOffset
  );
  return formatDateToYMD(targetDate);
};

/**
 * 텔레그램 공유용 출석 보고서 텍스트 생성
 */
export const formatAttendanceReport = ({
  weekNumber,
  serviceDate,
  dayType,
  groupName,
  options,
  members,
}: {
  weekNumber: string;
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

  const prefix = weekNumber.trim() ? `${weekNumber.trim()}. ` : '';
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