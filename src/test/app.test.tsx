import { act, userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { getDatabase } from '@/db/database';
import { selectTransactions } from '@/db/transactions';
import { useTransactions } from '@/store/transactions';
import type { CategoryId } from '@/types/transaction';

/**
 * Chạy cả app: đúng layout gốc, đúng các màn hình, SQLite thật. Test chỉ làm những gì người dùng
 * làm được, là đọc chữ trên màn hình và chạm. Nhờ vậy viết lại phần bên trong thì test vẫn đạt.
 */
async function openApp() {
  await renderRouter('./src/app');
  await screen.findByText('Sổ Chi Tiêu');
  return userEvent.setup();
}

beforeEach(async () => {
  const db = await getDatabase();
  await db.execAsync('DELETE FROM transactions');
});

test('thêm một giao dịch rồi thấy nó trong danh sách', async () => {
  const user = await openApp();
  await user.press(screen.getByRole('button', { name: 'Thêm giao dịch' }));
  await user.type(screen.getByLabelText('Số tiền'), '45000');
  expect(screen.getByLabelText('Số tiền')).toHaveDisplayValue('45.000');
  await user.press(screen.getByRole('radio', { name: 'Ăn uống' }));
  await user.type(screen.getByLabelText('Ghi chú'), 'Phở bò');
  await user.press(screen.getByRole('button', { name: 'Lưu' }));

  expect(await screen.findByText('Phở bò')).toBeOnTheScreen();
  expect(screen).toHavePathname('/');
  // Nằm trong database thật chứ không chỉ trên màn hình.
  expect(await selectTransactions()).toMatchObject([{ note: 'Phở bò', amount: 45_000 }]);
});

test('bấm Lưu khi còn thiếu thì báo lỗi và ở lại form', async () => {
  const user = await openApp();
  await user.press(screen.getByRole('button', { name: 'Thêm giao dịch' }));
  expect(screen.queryByRole('alert')).toBeNull();
  await user.press(screen.getByRole('button', { name: 'Lưu' }));

  expect(screen.getByText('Nhập số tiền lớn hơn 0.')).toBeOnTheScreen();
  expect(screen.getByText('Chọn một danh mục.')).toBeOnTheScreen();
  expect(screen).toHavePathname('/transaction/new');
});

test('đang nhập dở mà bấm Huỷ thì được hỏi lại', async () => {
  // Hộp thoại do hệ điều hành vẽ nên không có trên màn hình của test. Bắt lấy lời gọi thay vào đó.
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = await openApp();
  await user.press(screen.getByRole('button', { name: 'Thêm giao dịch' }));
  await user.type(screen.getByLabelText('Số tiền'), '45000');
  await user.press(screen.getByRole('button', { name: 'Huỷ' }));

  expect(screen).toHavePathname('/transaction/new');
  const [title, , buttons] = alert.mock.lastCall!;
  expect(title).toBe('Bỏ những gì vừa nhập?');

  await act(async () => buttons?.find(({ text }) => text === 'Bỏ')?.onPress?.());
  expect(screen).toHavePathname('/');
});

test('một màn hình hỏng thì vẫn đi sang tab khác được', async () => {
  // React in lỗi ra console kể cả khi đã bắt được. Ở đây lỗi là cố ý.
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const user = await openApp();
  await act(async () => {
    const broken = {
      categoryId: 'khong-ton-tai' as CategoryId,
      occurredAt: new Date().toISOString(),
    };
    useTransactions.setState({
      transactions: [{ id: '1', type: 'expense', amount: 1, note: '', receipt: null, ...broken }],
    });
  });

  expect(screen.getByText('Màn hình này gặp lỗi')).toBeOnTheScreen();
  await user.press(screen.getByText('Cài đặt'));
  expect(screen.getByRole('switch', { name: 'Khoá app' })).toBeOnTheScreen();
});
