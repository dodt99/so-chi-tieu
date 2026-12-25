import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotFound } from '@/components/not-found';
import { ReceiptImage } from '@/components/receipt-image';
import { receiptUri } from '@/lib/receipts';
import { useTransactions } from '@/store/transactions';

/** Xem trọn tấm ảnh, vì khung ở màn hình chi tiết chỉ hiện được một phần. */
export default function ReceiptScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const receipt = useTransactions(
    (state) => state.transactions.find((item) => item.id === id)?.receipt,
  );

  if (!receipt) return <NotFound message="Giao dịch này không có ảnh hoá đơn." />;

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
      <ReceiptImage uri={receiptUri(receipt)} contentFit="contain" style={styles.image} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
  },
  image: {
    flex: 1,
  },
});
