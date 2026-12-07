import { defineStore } from "pinia";
import { settingsRepository, type SettingsData } from "../../infrastructure/api/SettingsRepository";

export interface SchoolInfo {
  schoolNameEn: string;
  schoolNameLo: string;
  contactEmail: string;
  contactPhone: string;
}

export interface WhatsAppConfig {
  phoneNumberId: string;
  accessToken: string;
}

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export interface NotificationChannelConfig {
  default: "whatsapp" | "email";
}

/** The school account parents transfer top-ups to. */
export interface PaymentInfo {
  bankName: string;
  accountName: string;
  accountNumber: string;
  qrUrl?: string;
  note?: string;
}

/** At the cut-off on a school day, students with no tap, leave or teacher mark become absent. */
export interface AutoAbsenceSettings {
  enabled: boolean;
  cutoffTime: string; // "HH:MM"
  schoolDays: number[]; // 0 = Sunday … 6 = Saturday
  notifyParents: boolean;
}

/** Gate scans: repeat-scan window and minimum stay after a check-in before a check-out counts. */
export interface AttendanceScanSettings {
  duplicateSeconds: number; // 5 … 3600
  minStayMinutes: number; // 0 (off) … 600
  schoolStart: string; // "HH:MM": arriving later is late
  schoolEnd: string; // "HH:MM": leaving earlier is an early leave
  lunchBreak: boolean; // students may go out at lunch and come back
  lunchStart: string;
  lunchEnd: string;
}
// A typical Lao school day.
export const ATTENDANCE_SCAN_DEFAULTS: AttendanceScanSettings = {
  duplicateSeconds: 60, minStayMinutes: 30, schoolStart: '08:00', schoolEnd: '17:00', lunchBreak: false, lunchStart: '12:00', lunchEnd: '13:00',
};

/** Tell everyone (in-app) on the school day before a day off. */
export interface HolidayReminderSettings {
  enabled: boolean;
  sendTime: string; // "HH:MM"
}
export const HOLIDAY_REMINDER_DEFAULTS: HolidayReminderSettings = { enabled: true, sendTime: '16:00' };

/** Automatic reminders to parents about unpaid fees, before and after the due date. */
export interface FeeReminderSettings {
  enabled: boolean;
  daysBefore: number;
  repeatEveryDays: number;
  maxOverdue: number;
  sendTime: string; // "HH:MM"
}

export const useSettingsStore = defineStore("settings", {
  state: () => ({
    schoolInfo: {
      schoolNameEn: "",
      schoolNameLo: "",
      contactEmail: "",
      contactPhone: "",
    } as SchoolInfo,
    whatsapp: { phoneNumberId: "", accessToken: "" } as WhatsAppConfig,
    email: {
      host: "",
      port: 587,
      secure: false,
      user: "",
      pass: "",
      from: "",
    } as EmailConfig,
    notificationChannel: { default: "whatsapp" } as NotificationChannelConfig,
    paymentInfo: null as PaymentInfo | null,
    autoAbsence: null as AutoAbsenceSettings | null,
    holidayReminder: null as HolidayReminderSettings | null,
    attendanceScan: null as AttendanceScanSettings | null,
    // Low wallet balance alert for parents who set no threshold themselves; null = off.
    lowBalanceDefault: null as number | null,
    feeReminders: null as FeeReminderSettings | null,
    // The optional modules as saved (a missing key = on); useModulesStore holds what is in effect.
    modules: {} as Record<string, boolean>,
    loaded: false,
  }),

  actions: {
    /** Only the school's name and contacts: for pages open to teachers and parents too. */
    async loadSchoolInfo() {
      if (this.loaded) return;
      const res = await settingsRepository.getSchoolInfo();
      if (res.data?.schoolInfo) this.schoolInfo = { ...this.schoolInfo, ...res.data.schoolInfo };
    },

    async loadSettings() {
      if (this.loaded) return;
      const res = await settingsRepository.getSettings();
      const data: SettingsData = res.data?.settings ?? {};
      if (data.schoolInfo) this.schoolInfo = { ...this.schoolInfo, ...data.schoolInfo };
      if (data.whatsapp) this.whatsapp = data.whatsapp as WhatsAppConfig;
      if (data.email) this.email = data.email as EmailConfig;
      if (data.notificationChannel)
        this.notificationChannel = data.notificationChannel as NotificationChannelConfig;
      if (data.paymentInfo) this.paymentInfo = data.paymentInfo as PaymentInfo;
      if (data.autoAbsence) this.autoAbsence = data.autoAbsence as AutoAbsenceSettings;
      if (data.holidayReminder) this.holidayReminder = data.holidayReminder as HolidayReminderSettings;
      if (data.attendanceScan) this.attendanceScan = data.attendanceScan as AttendanceScanSettings;
      if (data.feeReminders) this.feeReminders = data.feeReminders as FeeReminderSettings;
      this.modules = (data.modules as Record<string, boolean> | undefined) ?? {};
      this.lowBalanceDefault = (data.lowBalanceAlert as { defaultThreshold?: number | null } | undefined)?.defaultThreshold ?? null;
      this.loaded = true;
    },

    async saveSchoolInfo(info: SchoolInfo) {
      await settingsRepository.updateSettings({ schoolInfo: info });
      this.schoolInfo = { ...info };
    },

    async savePaymentInfo(info: PaymentInfo) {
      await settingsRepository.updateSettings({ paymentInfo: info });
      this.paymentInfo = { ...info };
    },

    async saveFeeReminders(value: FeeReminderSettings) {
      await settingsRepository.updateSettings({ feeReminders: value });
      this.feeReminders = { ...value };
    },

    async saveModules(value: Record<string, boolean>) {
      await settingsRepository.updateSettings({ modules: value });
      this.modules = { ...value };
    },

    async saveLowBalanceDefault(defaultThreshold: number | null) {
      await settingsRepository.updateSettings({ lowBalanceAlert: { defaultThreshold } });
      this.lowBalanceDefault = defaultThreshold;
    },

    async saveAttendanceScan(value: AttendanceScanSettings) {
      await settingsRepository.updateSettings({ attendanceScan: value });
      this.attendanceScan = { ...value };
    },

    async saveHolidayReminder(value: HolidayReminderSettings) {
      await settingsRepository.updateSettings({ holidayReminder: value });
      this.holidayReminder = { ...value };
    },

    async saveAutoAbsence(value: AutoAbsenceSettings) {
      await settingsRepository.updateSettings({ autoAbsence: value });
      this.autoAbsence = { ...value, schoolDays: [...value.schoolDays] };
    },

    // Saves the chosen channel together with its connection details in one request.
    async saveNotificationSetup(
      setup: { channel: "whatsapp"; config: WhatsAppConfig } | { channel: "email"; config: EmailConfig },
    ) {
      const notificationChannel = { default: setup.channel };
      await settingsRepository.updateSettings({ notificationChannel, [setup.channel]: setup.config });
      this.notificationChannel = notificationChannel;
      if (setup.channel === "whatsapp") this.whatsapp = { ...setup.config };
      else this.email = { ...setup.config };
    },
  },
});
