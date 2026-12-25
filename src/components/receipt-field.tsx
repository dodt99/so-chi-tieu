import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { ReceiptImage } from '@/components/receipt-image';
import { TextButton } from '@/components/text-button';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { showError } from '@/lib/confirm';
import { choosePhoto, takePhoto } from '@/lib/receipt-photo';

type ReceiptFieldProps = {
  /** Địa chỉ ảnh, null là chưa có. */
  value: string | null;
  onChange: (uri: string | null) => void;
};

export function ReceiptField({ value, onChange }: ReceiptFieldProps) {
  const [busy, setBusy] = useState(false);

  const pick = async (source: () => Promise<string | null>) => {
    Keyboard.dismiss();
    setBusy(true);
    try {
      const uri = await source();
      if (uri) onChange(uri);
    } catch (error) {
      // Ví dụ: máy ảo iPhone không có máy ảnh.
      console.error(error);
      showError('Chưa lấy được ảnh', 'Hãy thử lại, hoặc chọn một ảnh có sẵn.');
    }
    setBusy(false);
  };

  if (value) {
    return (
      <View>
        {/* key: đổi sang ảnh khác thì quên lỗi của ảnh cũ đi. */}
        <ReceiptImage key={value} uri={value} contentFit="cover" style={styles.preview} />
        <TextButton label="Bỏ ảnh" color="danger" onPress={() => onChange(null)} />
      </View>
    );
  }

  return (
    <View style={styles.sources}>
      <SourceButton
        label="Chụp ảnh"
        icon={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
        disabled={busy}
        onPress={() => pick(takePhoto)}
      />
      <SourceButton
        label="Chọn ảnh có sẵn"
        icon={{ ios: 'photo', android: 'photo_library', web: 'photo_library' }}
        disabled={busy}
        onPress={() => pick(choosePhoto)}
      />
    </View>
  );
}

type SourceButtonProps = {
  label: string;
  icon: IconName;
  disabled: boolean;
  onPress: () => void;
};

function SourceButton({ label, icon, disabled, onPress }: SourceButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      role="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.source,
        { backgroundColor: colors.surface, opacity: pressed || disabled ? 0.6 : 1 },
      ]}>
      <AppIcon name={icon} color={colors.text} />
      <AppText variant="bodyStrong">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  preview: {
    height: 200,
    borderRadius: Radius.md,
  },
  sources: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  source: {
    // Hai nút chia đôi hàng. Người dùng đặt cỡ chữ lớn thì nút thứ hai tự xuống dòng.
    flexGrow: 1,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
});
