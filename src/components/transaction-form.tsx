import { Stack, usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { ChoiceBar, type Choice } from '@/components/choice-bar';
import { DateStepper } from '@/components/date-stepper';
import { HeaderButton } from '@/components/header-button';
import { ReceiptField } from '@/components/receipt-field';
import { TextButton } from '@/components/text-button';
import { CATEGORIES, CATEGORY_IDS } from '@/constants/categories';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useNow } from '@/hooks/use-now';
import { confirm, showError } from '@/lib/confirm';
import { formatAmount } from '@/lib/format';
import { success } from '@/lib/haptics';
import { saveReceipt } from '@/lib/receipts';
import {
  hasChanges,
  parseAmount,
  toFormValues,
  validateForm,
  type FormValues,
} from '@/lib/transaction-form';
import type { TransactionDraft } from '@/store/transactions';
import type { Transaction, TransactionType } from '@/types/transaction';

const TYPE_CHOICES: Choice<TransactionType>[] = [
  { value: 'expense', label: 'Chi' },
  { value: 'income', label: 'Thu' },
];

const CATEGORY_CHOICES = CATEGORY_IDS.map((id) => ({ value: id, ...CATEGORIES[id] }));

type TransactionFormProps = {
  /** Bỏ trống là thêm mới. */
  transaction?: Transaction;
  onSave: (draft: TransactionDraft) => Promise<void>;
  /** Có thì hiện nút xoá. */
  onDelete?: () => Promise<void>;
};

/**
 * Form dùng chung cho màn hình thêm và sửa.
 *
 * Không có thẻ <form>, nên cũng không có onSubmit, FormData hay `required` của trình duyệt.
 * Mọi thứ đi qua state và onPress.
 */
export function TransactionForm({ transaction, onSave, onDelete }: TransactionFormProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = useNow();

  // Giữ lại giá trị lúc mở form để biết người dùng đã sửa gì chưa.
  const [initial] = useState(() => toFormValues(transaction));
  const [values, setValues] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const amountRef = useRef<TextInputInstance>(null);
  const noteRef = useRef<TextInputInstance>(null);
  const busyRef = useRef(false);

  // Kiểm tra lại mỗi lần render, nhưng chỉ báo lỗi sau khi đã bấm Lưu một lần.
  // Nhờ vậy vừa sửa xong ô nào là lỗi ở ô đó tự biến mất.
  const result = validateForm(values);
  const errors = attempted && !result.ok ? result.errors : {};

  const change = (patch: Partial<FormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  // Chặn mọi đường thoát khi chưa lưu: nút Huỷ, vuốt modal xuống, nút Back của Android.
  const allowLeaving = usePreventRemove(hasChanges(initial, values) && !leaving, ({ repeat }) =>
    confirm({
      title: 'Bỏ những gì vừa nhập?',
      message: 'Giao dịch này chưa được lưu.',
      cancelLabel: 'Nhập tiếp',
      confirmLabel: 'Bỏ',
      onConfirm: () => {
        setLeaving(true);
        // Chạy lại đúng thao tác vừa bị chặn.
        repeat();
      },
    }),
  );

  const save = async () => {
    // Màn hình vẫn nhận chạm trong lúc trượt xuống. Chạm "Lưu" hai lần thật nhanh sẽ lưu
    // thành hai giao dịch. Dùng ref vì nó đổi ngay, còn state phải chờ lần render sau.
    if (busyRef.current) return;

    if (!result.ok) {
      setAttempted(true);
      // Bàn phím có thể đang che phần danh mục, cất nó đi thì mới thấy lỗi.
      if (result.errors.amount) amountRef.current?.focus();
      else Keyboard.dismiss();
      return;
    }

    busyRef.current = true;
    try {
      // Chép ảnh trước, ghi database sau. Nếu app bị tắt giữa chừng thì chỉ thừa một file ảnh, lần
      // mở sau sẽ được dọn. Làm ngược lại thì database trỏ tới một tấm ảnh không tồn tại.
      const receipt = await resolveReceipt(values.photoUri);
      await onSave({ ...result.draft, receipt });
    } catch (error) {
      // Ghi xuống máy có thể hỏng, ví dụ khi hết dung lượng. Ở lại form để người dùng không mất
      // những gì đã nhập, và mở khoá nút Lưu cho họ thử lại.
      console.error(error);
      busyRef.current = false;
      showError('Chưa lưu được', 'Những gì bạn nhập vẫn còn đây. Hãy thử lại.');
      return;
    }

    success();
    setLeaving(true);
    allowLeaving();
    router.back();
  };

  /** Từ ảnh đang hiện trên form ra tên file để ghi vào database. */
  const resolveReceipt = async (photoUri: string | null) => {
    if (photoUri === null) return null;
    // Không đổi ảnh thì giữ nguyên file cũ, đừng chép thêm một bản.
    if (transaction && photoUri === initial.photoUri) return transaction.receipt;
    return saveReceipt(photoUri);
  };

  const remove = (deleteTransaction: () => Promise<void>) =>
    confirm({
      title: 'Xoá giao dịch này?',
      message: 'Bạn không thể hoàn tác.',
      cancelLabel: 'Giữ lại',
      confirmLabel: 'Xoá',
      onConfirm: () => {
        setLeaving(true);
        allowLeaving();
        // Rời đi trước rồi mới xoá. Xoá trước thì màn hình chi tiết bên dưới mất dữ liệu ngay
        // lúc đang hiện, và người dùng thấy loé dòng "Giao dịch này không còn tồn tại".
        router.dismissTo('/');
        deleteTransaction().catch((error) => {
          console.error(error);
          showError('Chưa xoá được', 'Giao dịch vẫn còn trong sổ. Hãy thử lại.');
        });
      },
    });

  return (
    <>
      <Stack.Screen
        options={{
          // Android đã có mũi tên Back, modal của iOS thì không có nút nào.
          ...(Platform.OS === 'ios' && {
            headerLeft: () => <HeaderButton label="Huỷ" onPress={router.back} />,
          }),
          // Nút Lưu nằm trên thanh tiêu đề nên bàn phím không bao giờ che được nó.
          headerRight: () => <HeaderButton label="Lưu" onPress={save} />,
        }}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
        // Mặc định, khi bàn phím đang mở thì lần chạm đầu tiên chỉ để đóng bàn phím, nút bên dưới
        // không nhận được. "handled": chạm trúng nút thì nút ăn, chạm chỗ trống mới đóng bàn phím.
        keyboardShouldPersistTaps="handled"
        // Bàn phím số của iPhone không có phím Xong. Kéo nhẹ form là đóng được bàn phím.
        keyboardDismissMode="on-drag"
        // Chỉ iOS: chừa thêm chỗ ở cuối bằng chiều cao bàn phím, để cuộn tới được dòng cuối.
        automaticallyAdjustKeyboardInsets>
        <ChoiceBar
          label="Loại giao dịch"
          choices={TYPE_CHOICES}
          value={values.type}
          onChange={(type) => change({ type })}
        />

        <Field label="Số tiền" error={errors.amount}>
          <View style={[styles.amountBox, { backgroundColor: colors.surface }]}>
            <TextInput
              ref={amountRef}
              aria-label="Số tiền"
              // Ô nhập giữ số, màn hình hiện chữ: state là 45000, người dùng thấy "45.000".
              value={values.amount === null ? '' : formatAmount(values.amount)}
              // Không có event.target.value. Hàm nhận thẳng chuỗi mới.
              onChangeText={(text) => change({ amount: parseAmount(text) })}
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              inputMode="numeric"
              // Chỉ tự mở bàn phím khi thêm mới. Khi sửa thì chưa biết người dùng muốn sửa ô nào.
              autoFocus={!transaction}
              enterKeyHint="next"
              // "submit": bấm phím Tiếp thì gọi onSubmitEditing mà không đóng bàn phím lại.
              submitBehavior="submit"
              onSubmitEditing={() => noteRef.current?.focus()}
              style={[styles.amountInput, { color: colors.text }]}
            />
            <AppText variant="amountLarge" color="textMuted">
              ₫
            </AppText>
          </View>
        </Field>

        <Field label="Ghi chú">
          <TextInput
            ref={noteRef}
            aria-label="Ghi chú"
            value={values.note}
            // Để nguyên chữ người dùng gõ, đừng trim() hay viết hoa ở đây. Bộ gõ tiếng Việt còn
            // đang ghép dấu, sửa chuỗi giữa chừng dễ làm mất dấu hoặc lặp chữ.
            onChangeText={(note) => change({ note })}
            placeholder="Không bắt buộc"
            placeholderTextColor={colors.textMuted}
            maxLength={100}
            enterKeyHint="done"
            style={[styles.noteInput, { color: colors.text, backgroundColor: colors.surface }]}
          />
        </Field>

        <Field label="Danh mục" error={errors.categoryId}>
          <ChoiceBar
            label="Danh mục"
            choices={CATEGORY_CHOICES}
            value={values.categoryId}
            onChange={(categoryId) => change({ categoryId })}
          />
        </Field>

        <Field label="Ngày">
          <DateStepper value={values.date} now={now} onChange={(date) => change({ date })} />
        </Field>

        <Field label="Ảnh hoá đơn">
          <ReceiptField value={values.photoUri} onChange={(photoUri) => change({ photoUri })} />
        </Field>

        {onDelete && (
          <TextButton label="Xoá giao dịch" color="danger" onPress={() => remove(onDelete)} />
        )}
      </ScrollView>
    </>
  );
}

type FieldProps = {
  label: string;
  error?: string;
  children: ReactNode;
};

function Field({ label, error, children }: FieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="bodyStrong">{label}</AppText>
      {children}
      {error && (
        <AppText variant="caption" color="danger" role="alert">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.lg,
    padding: Spacing.md,
  },
  field: {
    gap: Spacing.sm,
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
  amountInput: {
    flex: 1,
    // Chỉ cần cho bản web: thẻ <input> có độ rộng tối thiểu riêng nên không chịu co lại,
    // đẩy ký hiệu ₫ ra ngoài màn hình. Trên điện thoại, minWidth vốn đã là 0.
    minWidth: 0,
    // Không đặt lineHeight cho TextInput: trên iOS chữ sẽ lệch khỏi giữa ô.
    fontSize: 34,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    paddingVertical: Spacing.md,
    paddingHorizontal: 0,
  },
  noteInput: {
    minHeight: 52,
    // TextInput cũng không thừa hưởng cỡ chữ. Mặc định của nó là 14.
    fontSize: 16,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
});
