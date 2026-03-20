export type Emotion = number; // 0 to 100

export type CompanyMemo = {
  id: string;
  companyName: string;
  salary: string;
  transfer: boolean;
  annualHolidays: number;
  holidayNote?: string;
  location: string;
  locationNote?: string;
  jobType: string;
  workingHours: string;
  benefits?: string;
  recruitUrl?: string;
  mypageUrl?: string;
  mypageId?: string;
  mypagePassword?: string;
  coverImage?: string;
  emotion: Emotion;
  freeMemo?: string;
  createdAt: Date;
};

export type EducationLevel =
  | 'highschool'
  | 'kosen'
  | 'juniorCollege'
  | 'vocational'
  | 'bachelor'
  | 'master'
  | 'doctor';

export type RankingWeights = {
  salary: number;
  holiday: number;
  location: number;
  emotion: number;
};

export type ThemeColor = 'blue' | 'green' | 'purple' | 'orange';

export type NotificationRule = {
  id: string;
  daysBefore: number;  // 0=当日, 1=前日, 2=2日前, ...
  hour: number;        // 0-23
  minute: number;      // 0-59
};

export type UserSettings = {
  graduationYear: number;
  educationLevel: EducationLevel;
  preferredLocations: string[];
  preferredSalary: number; // Unit: Man Yen
  preferredAnnualHolidays: number;
  rankingWeights: RankingWeights;
  themeColor: ThemeColor;
  calendarFirstDay: 0 | 1; // 0: Sunday, 1: Monday
  calendarLanguage: 'en' | 'jp';
  notificationEnabled: boolean;
  notificationRules: NotificationRule[];
  isOnboardingComplete: boolean;
};

export type JobEventType = 
  | 'es_deadline'
  | 'apply_deadline'
  | 'intern_deadline'
  | 'info_session'
  | 'test'
  | 'interview'
  | 'final_interview'
  | 'offer'
  | 'other';

export type JobEvent = {
  id: string;
  companyId: string;
  companyName: string;
  type: JobEventType;
  title: string;
  date: string; // ISO string for date
  note?: string;
  notificationEnabled: boolean;
};
