import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

type ReceiptImageProps = {
  uri: string;
  /** Như object-fit trong CSS: "cover" lấp đầy khung và cắt bớt, "contain" hiện trọn ảnh. */
  contentFit: 'cover' | 'contain';
  style: StyleProp<ImageStyle>;
};

export function ReceiptImage({ uri, contentFit, style }: ReceiptImageProps) {
  const colors = useColors();
  const [failed, setFailed] = useState(false);

  // Database còn mà file mất là chuyện có thể xảy ra, ví dụ khi khôi phục bản sao lưu thiếu ảnh.
  if (failed) {
    return (
      <View style={[styles.missing, { backgroundColor: colors.surface }]}>
        <AppText color="textMuted">Không tìm thấy ảnh này trên máy.</AppText>
      </View>
    );
  }

  return (
    <Image
      source={uri}
      // Không có `accessible` thì VoiceOver lướt qua ảnh. Dùng accessibilityLabel thay cho `alt` vì
      // bản web của expo-image đang bỏ sót `alt`.
      accessible
      accessibilityLabel="Ảnh hoá đơn"
      contentFit={contentFit}
      onError={() => setFailed(true)}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  missing: {
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
});
