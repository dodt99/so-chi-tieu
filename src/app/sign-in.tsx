import { useMutation } from '@tanstack/react-query';
import { modelName } from 'expo-device';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { HeaderButton } from '@/components/header-button';
import { PrimaryButton } from '@/components/primary-button';
import { TextButton } from '@/components/text-button';
import { Radius, Spacing } from '@/constants/theme';
import { inOrder } from '@/db/database';
import { selectOwner } from '@/db/sync';
import { useColors } from '@/hooks/use-colors';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/store/session';
import { useTransactions } from '@/store/transactions';
import type { SignInResponse, User } from '@/types/api';

const DEVICE_NAME = modelName ?? (Platform.OS === 'web' ? 'Trình duyệt' : 'Điện thoại');

/** Sổ trên máy đang thuộc tài khoản khác với tài khoản vừa đăng nhập. */
type Conflict = { owner: User; response: SignInResponse };

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const signIn = useSession((state) => state.signIn);
  const changeOwner = useTransactions((state) => state.changeOwner);

  // Phiên cũ hết hạn thì điền sẵn email, người dùng chỉ còn phải gõ mật khẩu.
  const [email, setEmail] = useState(() => useSession.getState().session?.user.email ?? '');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const finish = async ({ user, token }: SignInResponse, ledger?: 'keep' | 'replace') => {
    // Gắn sổ với tài khoản trước, cất token sau. Tắt app ở giữa thì chỉ là chưa đăng nhập, còn
    // làm ngược lại thì có token của người này đi kèm sổ của người kia.
    if (ledger) await changeOwner(user, ledger);
    // Không cần tự đóng màn hình: đăng nhập xong thì nó không còn được phép hiện nữa, và
    // Stack.Protected trong layout gốc sẽ gỡ nó đi.
    await signIn(user, token);
  };

  const submit = useMutation({
    mutationFn: () =>
      api<SignInResponse>(creating ? '/users' : '/session', {
        method: 'POST',
        body: { email, password, device: DEVICE_NAME },
      }),
    onSuccess: async (response) => {
      const owner = await inOrder(selectOwner);
      if (!owner) await finish(response, 'keep');
      else if (owner.id === response.user.id) await finish(response);
      else setConflict({ owner, response });
    },
    // Mặc định, mất mạng thì mutation nằm chờ tới khi có mạng mới chạy, và nút cứ xoay mãi.
    // Với đăng nhập thì nên báo lỗi ngay.
    networkMode: 'always',
  });

  useEffect(() => {
    if (!conflict) return;
    // Bỏ ngang khi đang được hỏi: huỷ luôn phiên vừa tạo, đừng để lại một máy ma trong danh sách.
    return () => {
      const { token } = conflict.response;
      if (useSession.getState().session?.token === token) return;
      api('/session', { method: 'DELETE', token }).catch(console.warn);
    };
  }, [conflict]);

  return (
    <>
      <Stack.Screen
        options={{
          title: creating ? 'Tạo tài khoản' : 'Đăng nhập',
          ...(Platform.OS === 'ios' && {
            headerLeft: () => <HeaderButton label="Huỷ" onPress={router.back} />,
          }),
        }}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {conflict ? (
          <ConflictChoice
            conflict={conflict}
            onChoose={(ledger) => finish(conflict.response, ledger)}
            onCancel={() => setConflict(null)}
          />
        ) : (
          <>
            <AppText color="textMuted">
              Các máy cùng một tài khoản sẽ có chung một sổ. Mất mạng vẫn ghi được như thường, có
              mạng lại thì tự gửi đi.
            </AppText>

            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              inputMode="email"
              // Bàn phím mặc định viết hoa chữ đầu và tự sửa chính tả. Với email thì cả hai đều
              // phá hỏng.
              autoCapitalize="none"
              autoCorrect={false}
              // Để trình quản lý mật khẩu của máy nhận ra và điền giúp.
              autoComplete="email"
              enterKeyHint="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <Input
              ref={passwordRef}
              label="Mật khẩu"
              value={password}
              onChangeText={setPassword}
              // Thay cho <input type="password">.
              secureTextEntry
              autoCapitalize="none"
              autoComplete={creating ? 'new-password' : 'current-password'}
              placeholder={creating ? 'Ít nhất 8 ký tự' : undefined}
              enterKeyHint="go"
              onSubmitEditing={() => submit.mutate()}
            />

            {submit.error && (
              <AppText color="danger" role="alert">
                {submit.error instanceof ApiError
                  ? submit.error.message
                  : 'Chưa đăng nhập được. Hãy thử lại.'}
              </AppText>
            )}

            <PrimaryButton
              label={creating ? 'Tạo tài khoản' : 'Đăng nhập'}
              busy={submit.isPending}
              onPress={() => submit.mutate()}
            />
            <TextButton
              label={creating ? 'Tôi đã có tài khoản' : 'Tạo tài khoản mới'}
              onPress={() => {
                setCreating(!creating);
                submit.reset();
              }}
            />
          </>
        )}
      </ScrollView>
    </>
  );
}

type ConflictChoiceProps = {
  conflict: Conflict;
  onChoose: (ledger: 'keep' | 'replace') => void;
  onCancel: () => void;
};

/** Không tự quyết giúp: gộp nhầm thì lộ sổ của người này cho người kia, xoá nhầm thì mất sổ. */
function ConflictChoice({ conflict, onChoose, onCancel }: ConflictChoiceProps) {
  const count = useTransactions((state) => state.transactions.length);
  const pending = useTransactions((state) => state.pending);

  return (
    <>
      <AppText variant="bodyStrong" role="heading">
        Sổ trên máy này của {conflict.owner.email}
      </AppText>
      <AppText color="textMuted">
        Sổ đang có {count} giao dịch
        {pending > 0 && `, trong đó ${pending} thay đổi chưa gửi lên tài khoản đó`}. Bạn muốn làm gì
        với nó khi đăng nhập bằng {conflict.response.user.email}?
      </AppText>
      <PrimaryButton label="Gộp vào tài khoản mới" onPress={() => onChoose('keep')} />
      <TextButton
        label="Xoá khỏi máy này, tải sổ của tài khoản mới"
        color="danger"
        onPress={() => onChoose('replace')}
      />
      <TextButton label="Thôi, không đăng nhập nữa" onPress={onCancel} />
    </>
  );
}

type InputProps = TextInputProps & {
  label: string;
  ref?: React.Ref<TextInputInstance>;
};

function Input({ label, ...props }: InputProps) {
  const colors = useColors();

  return (
    <View style={styles.field}>
      <AppText variant="bodyStrong">{label}</AppText>
      <TextInput
        aria-label={label}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text, backgroundColor: colors.surface }]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.md,
    padding: Spacing.md,
  },
  field: {
    gap: Spacing.sm,
  },
  input: {
    minHeight: 52,
    fontSize: 16,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
});
