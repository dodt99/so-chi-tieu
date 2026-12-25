import { create } from 'zustand';

import { hasDeviceLock, verifyOwner } from '@/lib/device-lock';
import { useSettings } from '@/store/settings';

/** Rời app chưa quá chừng này thì quay lại không phải mở khoá. */
const GRACE_MS = 60_000;

type LockStore = {
  locked: boolean;
  /** Khoá ngay lúc mở app. */
  lock: () => void;
  /** App vừa xuống nền. */
  leave: () => void;
  /** App vừa hiện trở lại. */
  comeBack: () => void;
  /** Hỏi vân tay, khuôn mặt hoặc mật mã. Đúng thì mở. */
  unlock: () => Promise<void>;
};

// Ba biến này không làm giao diện thay đổi nên không cần nằm trong store.
let away = false;
let asking = false;
/** Lúc rời app khi đang KHÔNG khoá. null nghĩa là không được hưởng thời gian ân hạn. */
let graceFrom: number | null = null;

/** Trạng thái khoá. Chỉ nằm trong bộ nhớ: tắt hẳn app rồi mở lại thì luôn khoá từ đầu. */
export const useLock = create<LockStore>()((set, get) => ({
  locked: false,

  lock: () => {
    // Mở app lần đầu cũng coi như vừa đi đâu về, để comeBack() bên dưới lo nốt việc hỏi mở khoá.
    away = true;
    graceFrom = null;
    set({ locked: true });
  },

  leave: () => {
    // Màn hình nhập mã PIN của Android là một ứng dụng khác, nên chính việc hỏi mở khoá cũng đẩy
    // app xuống nền. Không bỏ qua lần đó thì bấm Huỷ xong sẽ bị hỏi lại mãi.
    if (asking) return;
    away = true;

    // Đang khoá sẵn thì không tính ân hạn. Thiếu dòng này, người lạ mở app, gặp màn hình khoá,
    // ra màn hình chính rồi quay lại trong một phút là vào được.
    if (!useSettings.getState().settings.lockEnabled || get().locked) return;

    // Khoá ngay lúc RỜI đi chứ không chờ lúc về. Hệ điều hành hiện lại hình cũ của app trước khi
    // JavaScript kịp chạy, nên lúc về mới khoá thì số tiền đã lộ ra trong chớp mắt.
    graceFrom = Date.now();
    set({ locked: true });
  },

  comeBack: () => {
    if (asking || !away) return;
    away = false;
    if (!get().locked) return;

    const elapsed = graceFrom === null ? Infinity : Date.now() - graceFrom;
    graceFrom = null;
    // Số âm nghĩa là đồng hồ của máy vừa bị vặn lùi, đừng tin.
    if (elapsed >= 0 && elapsed < GRACE_MS) set({ locked: false });
    else get().unlock();
  },

  unlock: async () => {
    if (asking) return;
    asking = true;
    try {
      // Chủ máy có thể đã gỡ mật mã sau khi bật khoá app. Lúc đó không còn gì để hỏi, mà giữ khoá
      // thì chính họ cũng không vào được nữa. Muốn gỡ mật mã phải nhập mật mã, nên mở là an toàn.
      const allowed = !(await hasDeviceLock()) || (await verifyOwner('Mở khoá Sổ Chi Tiêu'));
      if (allowed) set({ locked: false });
    } catch (error) {
      // Vẫn khoá. Màn hình khoá có nút để thử lại.
      console.error(error);
    } finally {
      asking = false;
    }
  },
}));
