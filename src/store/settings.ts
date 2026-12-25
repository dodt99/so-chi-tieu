import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

export type Settings = {
  lockEnabled: boolean;
  reminderEnabled: boolean;
  /** Giờ nhắc, tính bằng số phút từ nửa đêm. 21:00 là 1260. */
  reminderTime: number;
};

const DEFAULTS: Settings = {
  lockEnabled: false,
  reminderEnabled: false,
  reminderTime: 21 * 60,
};

const KEY = 'settings';

type SettingsStore = {
  settings: Settings;
  load: () => Promise<void>;
  change: (patch: Partial<Settings>) => Promise<void>;
};

/** Cài đặt chỉ là vài giá trị lẻ, không có gì để truy vấn, nên dùng kv-store thay vì thêm bảng. */
export const useSettings = create<SettingsStore>()((set, get) => ({
  settings: DEFAULTS,

  load: async () => {
    const saved = await Storage.getItem(KEY);
    // Trải giá trị mặc định ra trước. Bản app sau có thêm cài đặt mới thì máy còn giữ bản ghi cũ
    // vẫn đọc được, cài đặt nào thiếu sẽ lấy mặc định.
    set({ settings: { ...DEFAULTS, ...(saved ? JSON.parse(saved) : {}) } });
  },

  change: async (patch) => {
    const settings = { ...get().settings, ...patch };
    await Storage.setItem(KEY, JSON.stringify(settings));
    set({ settings });
  },
}));
