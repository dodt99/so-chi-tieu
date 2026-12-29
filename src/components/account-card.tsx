import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Card } from '@/components/card';
import { TextButton } from '@/components/text-button';
import { useOnline, useSync } from '@/hooks/use-sync';
import { hasServer } from '@/lib/api';
import { confirm, showError } from '@/lib/confirm';
import { formatTime } from '@/lib/date';
import { useSession } from '@/store/session';
import { useTransactions } from '@/store/transactions';

/** Tài khoản và tình trạng đồng bộ, nằm trong tab Cài đặt. */
export function AccountCard() {
  const router = useRouter();
  const session = useSession((state) => state.session);

  // Bản phát hành chưa có server thì đừng mời người ta đăng nhập vào một nơi không tồn tại.
  if (!hasServer) return null;

  if (!session) {
    return (
      <Card>
        <View>
          <AppText variant="bodyStrong">Dùng chung sổ trên nhiều máy</AppText>
          <AppText variant="caption" color="textMuted">
            Đăng nhập để giao dịch tự đồng bộ giữa các máy của bạn.
          </AppText>
        </View>
        <TextButton label="Đăng nhập" onPress={() => router.push('/sign-in')} />
      </Card>
    );
  }

  if (!session.token) {
    return (
      <Card>
        <View>
          <AppText variant="bodyStrong">{session.user.email}</AppText>
          <AppText variant="caption" color="danger" role="alert">
            Phiên đăng nhập đã hết nên sổ đang ngừng đồng bộ. Mọi thứ bạn ghi vẫn nằm trên máy này.
          </AppText>
        </View>
        <TextButton label="Đăng nhập lại" onPress={() => router.push('/sign-in')} />
      </Card>
    );
  }

  return <SignedInCard email={session.user.email} />;
}

function SignedInCard({ email }: { email: string }) {
  const router = useRouter();
  const sync = useSync();
  const signOut = useSession((state) => state.signOut);
  const deleteAccount = useSession((state) => state.deleteAccount);
  const pending = useTransactions((state) => state.pending);

  const askSignOut = () =>
    confirm({
      title: 'Đăng xuất?',
      message:
        'Sổ vẫn nằm trên máy này nhưng ngừng đồng bộ.' +
        (pending > 0 ? ` Còn ${pending} thay đổi chưa gửi, sẽ gửi khi bạn đăng nhập lại.` : ''),
      cancelLabel: 'Thôi',
      confirmLabel: 'Đăng xuất',
      onConfirm: signOut,
    });

  // App Store và Google Play đều đòi: app đã cho tạo tài khoản thì phải có chỗ để xoá.
  const askDelete = () =>
    confirm({
      title: 'Xoá tài khoản?',
      message:
        'Tài khoản và bản sao của sổ trên máy chủ bị xoá hẳn, không lấy lại được. Sổ trên các máy ' +
        'của bạn vẫn còn, chỉ ngừng đồng bộ.',
      cancelLabel: 'Thôi',
      confirmLabel: 'Xoá tài khoản',
      onConfirm: () => {
        deleteAccount().catch((error) => showError('Chưa xoá được tài khoản', error.message));
      },
    });

  return (
    <Card>
      <View>
        <AppText variant="bodyStrong">{email}</AppText>
        <SyncStatus />
        <AppText variant="caption" color="textMuted">
          Ảnh hoá đơn chưa được đồng bộ, chỉ xem được trên máy đã chụp.
        </AppText>
      </View>
      <View>
        <TextButton label="Đồng bộ ngay" onPress={() => sync.refetch({ cancelRefetch: false })} />
        <TextButton label="Các máy đã đăng nhập" onPress={() => router.push('/devices')} />
        <TextButton label="Đăng xuất" color="danger" onPress={askSignOut} />
        <TextButton label="Xoá tài khoản" color="danger" onPress={askDelete} />
      </View>
    </Card>
  );
}

function SyncStatus() {
  const online = useOnline();
  const pending = useTransactions((state) => state.pending);
  const { error, failureCount, dataUpdatedAt } = useSync();

  const waiting = pending > 0 ? ` ${pending} thay đổi đang chờ gửi.` : '';
  // Đang thử lại thì `error` vẫn là null, chỉ có failureCount tăng dần. Nói luôn cho người dùng
  // biết, đừng để họ nhìn "đang đồng bộ" suốt cả phút.
  const failed = error !== null || failureCount > 0;

  if (!online) {
    return (
      <AppText variant="caption" color="textMuted">
        Đang không có mạng.{waiting}
      </AppText>
    );
  }
  if (failed) {
    return (
      <AppText variant="caption" color="danger">
        {error?.message ?? 'Không kết nối được máy chủ, đang thử lại.'}
        {waiting}
      </AppText>
    );
  }
  return (
    <AppText variant="caption" color="textMuted">
      {pending > 0 || dataUpdatedAt === 0
        ? `Đang đồng bộ…${waiting}`
        : `Đã đồng bộ lúc ${formatTime(new Date(dataUpdatedAt))}.`}
    </AppText>
  );
}
