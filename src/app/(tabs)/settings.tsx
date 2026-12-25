import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Stepper } from '@/components/stepper';
import { TextButton } from '@/components/text-button';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useNow } from '@/hooks/use-now';
import { showError } from '@/lib/confirm';
import { formatClock } from '@/lib/date';
import { hasDeviceLock, verifyOwner } from '@/lib/device-lock';
import {
  allowReminders,
  cancelReminder,
  canNotify,
  scheduleReminder,
  sendTestReminder,
} from '@/lib/reminder';
import { useSettings } from '@/store/settings';

const MINUTES_PER_DAY = 24 * 60;
const TIME_STEP = 30;

/** Trình duyệt không có thứ tương đương cho cả hai tính năng ở màn hình này. */
const SUPPORTED = Platform.OS !== 'web';

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" role="heading">
          Cài đặt
        </AppText>
        {!SUPPORTED && (
          <AppText color="textMuted">Các tính năng này chỉ dùng được trên điện thoại.</AppText>
        )}
        <ReminderCard />
        <LockCard />
      </ScrollView>
    </View>
  );
}

function ReminderCard() {
  const { reminderEnabled, reminderTime } = useSettings((state) => state.settings);
  const change = useSettings((state) => state.change);
  const blocked = useNotificationsBlocked(reminderEnabled);

  // Giao cho hệ điều hành trước, xong mới ghi lại cài đặt. Hỏng ở bước nào thì công tắc cũng
  // không báo bật trong khi chẳng có lịch nhắc nào.
  const toggle = (enabled: boolean) =>
    attempt(async () => {
      if (enabled) {
        if (!(await allowReminders())) return;
        await scheduleReminder(reminderTime);
      } else {
        await cancelReminder();
      }
      await change({ reminderEnabled: enabled });
    });

  const shift = (minutes: number) =>
    attempt(async () => {
      const time = (reminderTime + minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY;
      await scheduleReminder(time);
      await change({ reminderTime: time });
    });

  return (
    <Card>
      <SwitchRow
        label="Nhắc ghi chép mỗi tối"
        description="Gửi một thông báo vào giờ bạn chọn."
        value={reminderEnabled}
        onChange={toggle}
      />
      {reminderEnabled && (
        <Stepper
          label={formatClock(reminderTime)}
          previousLabel="Nhắc sớm hơn 30 phút"
          nextLabel="Nhắc muộn hơn 30 phút"
          canGoNext
          onPrevious={() => shift(-TIME_STEP)}
          onNext={() => shift(TIME_STEP)}
        />
      )}
      {blocked && (
        <View>
          <AppText variant="caption" color="danger" role="alert">
            Máy đang chặn thông báo của app này, nên lời nhắc sẽ không hiện ra.
          </AppText>
          <TextButton label="Mở Cài đặt của máy" onPress={() => Linking.openSettings()} />
        </View>
      )}
      {/* __DEV__ là false trong bản phát hành, và cả đoạn này bị loại khỏi app. */}
      {__DEV__ && reminderEnabled && (
        <TextButton label="Gửi thử sau 5 giây" onPress={() => attempt(sendTestReminder)} />
      )}
    </Card>
  );
}

function LockCard() {
  const { lockEnabled } = useSettings((state) => state.settings);
  const change = useSettings((state) => state.change);

  const toggle = (enabled: boolean) =>
    attempt(async () => {
      if (enabled && !(await hasDeviceLock())) {
        showError('Máy chưa có khoá màn hình', 'Đặt mật mã cho máy trước, rồi quay lại đây.');
        return;
      }
      // Tắt cũng phải hỏi, nếu không ai mượn máy đang mở cũng gỡ khoá được.
      if (!(await verifyOwner(enabled ? 'Bật khoá app' : 'Tắt khoá app'))) return;
      await change({ lockEnabled: enabled });
    });

  return (
    <Card>
      <SwitchRow
        label="Khoá app"
        description="Hỏi vân tay, khuôn mặt hoặc mật mã của máy khi mở app, và khi quay lại sau hơn một phút."
        value={lockEnabled}
        onChange={toggle}
      />
    </Card>
  );
}

/** Quyền thông báo đổi ở ngoài app và app không được báo, nên hỏi lại mỗi lần app hiện trở lại. */
function useNotificationsBlocked(enabled: boolean): boolean {
  const [allowed, setAllowed] = useState(true);
  const now = useNow();

  useEffect(() => {
    if (!enabled) return;
    let stale = false;
    canNotify().then((result) => {
      if (!stale) setAllowed(result);
    }, console.warn);
    return () => {
      stale = true;
    };
  }, [enabled, now]);

  return enabled && !allowed;
}

async function attempt(action: () => Promise<void>) {
  try {
    await action();
  } catch (error) {
    console.error(error);
    showError('Chưa đổi được cài đặt', 'Hãy thử lại.');
  }
}

function Card({ children }: { children: ReactNode }) {
  const colors = useColors();
  return <View style={[styles.card, { backgroundColor: colors.surface }]}>{children}</View>;
}

type SwitchRowProps = {
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

function SwitchRow({ label, description, value, onChange }: SwitchRowProps) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <AppText variant="bodyStrong">{label}</AppText>
        <AppText variant="caption" color="textMuted">
          {description}
        </AppText>
      </View>
      {/* Công tắc thật của từng hệ điều hành. Nó chạy theo `value`: người dùng gạt mà `value`
          không đổi, ví dụ vì quyền bị từ chối, thì nó tự gạt về chỗ cũ. */}
      <Switch
        aria-label={label}
        value={value}
        onValueChange={onChange}
        disabled={!SUPPORTED}
        trackColor={{ true: colors.income }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: Spacing.md,
    padding: Spacing.md,
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowText: {
    flex: 1,
    gap: Spacing.xs,
  },
});
