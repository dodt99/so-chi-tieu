import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatVnd } from '@/lib/format';

type BalanceCardProps = {
  /** Số dư tính trên toàn bộ giao dịch, không theo tháng đang xem. */
  balance: number;
  income: number;
  expense: number;
  /** "YYYY-MM", tháng của hai số thu và chi. */
  month: string;
};

export function BalanceCard({ balance, income, expense, month }: BalanceCardProps) {
  const colors = useColors();
  const monthNumber = Number(month.slice(5));

  return (
    <View style={[styles.card, { backgroundColor: colors.primary }]}>
      <AppText variant="caption" color="onPrimaryMuted">
        Số dư
      </AppText>
      {/* Số quá dài thì tự co chữ lại cho vừa một dòng. CSS không có sẵn thứ này. */}
      <AppText variant="amountLarge" color="onPrimary" numberOfLines={1} adjustsFontSizeToFit>
        {formatVnd(balance)}
      </AppText>

      <View style={styles.row}>
        <Stat label={`Thu tháng ${monthNumber}`} value={income} />
        <Stat label={`Chi tháng ${monthNumber}`} value={expense} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color="onPrimaryMuted">
        {label}
      </AppText>
      <AppText variant="amount" color="onPrimary" numberOfLines={1} adjustsFontSizeToFit>
        {formatVnd(value)}
      </AppText>
    </View>
  );
}

// Phần style không phụ thuộc theme nằm trong StyleSheet, phần màu ghép thêm lúc render.
const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  row: {
    // Mặc định của RN là 'column', ngược với web. Muốn nằm ngang phải ghi rõ.
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  stat: {
    flex: 1,
  },
});
