import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Card } from '@/components/card';
import { TextButton } from '@/components/text-button';
import { Spacing } from '@/constants/theme';
import { useNow } from '@/hooks/use-now';
import { useOnline } from '@/hooks/use-sync';
import { confirm, showError } from '@/lib/confirm';
import { formatDayLabel, formatTime } from '@/lib/date';
import { useSession, userApi } from '@/store/session';
import type { Device } from '@/types/api';

/**
 * Các máy đang đăng nhập. Dữ liệu này là của server, máy không giữ bản nào, nên dùng TanStack Query
 * theo đúng cách bạn vẫn dùng trên web.
 */
export default function DevicesScreen() {
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const queryClient = useQueryClient();
  const userId = useSession((state) => state.session?.user.id);
  const queryKey = ['devices', userId];

  const devices = useQuery({ queryKey, queryFn: () => userApi<Device[]>('/devices') });

  const signOutDevice = useMutation({
    mutationFn: (id: string) => userApi<void>(`/devices/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (error) => showError('Chưa đăng xuất được máy đó', error.message),
    networkMode: 'always',
  });

  const ask = (device: Device) =>
    confirm({
      title: `Đăng xuất ${device.name}?`,
      message: 'Máy đó sẽ ngừng đồng bộ. Sổ đã tải về máy đó thì vẫn còn trên máy đó.',
      cancelLabel: 'Thôi',
      confirmLabel: 'Đăng xuất',
      onConfirm: () => signOutDevice.mutate(device.id),
    });

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
      {devices.data?.map((device) => (
        <DeviceCard key={device.id} device={device} onSignOut={() => ask(device)} />
      ))}

      {/* Có dữ liệu cũ thì cứ hiện, kể cả khi lần tải lại bị lỗi. */}
      {!devices.data && !online && (
        <AppText color="textMuted">Cần có mạng để xem danh sách này.</AppText>
      )}
      {!devices.data && devices.error && online && (
        <View>
          <AppText color="danger" role="alert">
            {devices.error.message}
          </AppText>
          <TextButton label="Thử lại" onPress={() => devices.refetch()} />
        </View>
      )}
      {devices.isLoading && <ActivityIndicator />}
    </ScrollView>
  );
}

function DeviceCard({ device, onSignOut }: { device: Device; onSignOut: () => void }) {
  const now = useNow();
  const lastSeen = new Date(device.lastSeenAt);

  return (
    <Card>
      <View>
        <AppText variant="bodyStrong">{device.name}</AppText>
        <AppText variant="caption" color="textMuted">
          {device.current
            ? 'Máy này'
            : `Đồng bộ lần cuối: ${formatDayLabel(lastSeen, now)}, ${formatTime(lastSeen)}`}
        </AppText>
      </View>
      {!device.current && (
        <TextButton label="Đăng xuất máy này" color="danger" onPress={onSignOut} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.md,
    padding: Spacing.md,
  },
});
