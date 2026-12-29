# Lời giải Phần 8

Đề bài nằm ở [08-kiem-thu-va-phat-hanh.md](08-kiem-thu-va-phat-hanh.md#11-bài-tập).

Cả năm bài đã được chạy thử trong một bản chép của dự án. Với bài 2, 3 và 5, code còn được cố tình làm hỏng để chắc là test trượt. Hai thứ chưa thử được: bài 4 chưa chạy trên GitHub, chỉ mới chạy đúng các lệnh đó trên một bản tải về sạch ở giờ UTC. Bài 5 chưa thử với một bản OTA thật, vì cần tài khoản Expo.

## Bài 1. Lỗi thật trong repo này

`src/test/format.test.ts`:

```ts
import { formatCompactVnd } from '@/lib/format';

test.each([
  [500, '500'],
  [45_000, '45k'],
  [999_949, '999,9k'],
  [999_999, '1 tr'],
  [2_500_000, '2,5 tr'],
  [999_999_999, '1 tỷ'],
])('%d → %s', (amount, text) => {
  // Khoảng trắng trong kết quả là loại không ngắt dòng. Đổi ra loại thường cho dễ viết bảng ở trên.
  expect(formatCompactVnd(amount).replace('\u00A0', ' ')).toBe(text);
});
```

Hai dòng trượt: `999.999` ra `1.000k`, và `999.999.999` ra `1.000 tr`. Hàm chọn đơn vị theo số gốc, rồi mới làm tròn còn một chữ số lẻ. Làm tròn xong thì con số đã nhảy sang đơn vị trên. Sửa trong `src/lib/format.ts`:

```ts
// Làm tròn còn một chữ số lẻ thì 999,95 đã thành 1.000. Phải đổi sang đơn vị lớn hơn từ đó.
if (amount >= 999.95e6) return `${compactFormatter.format(amount / 1e9)}\u00A0tỷ`;
if (amount >= 999.95e3) return `${compactFormatter.format(amount / 1e6)}\u00A0tr`;
```

Bài học: lỗi hay nằm ở ranh giới, nên khi viết bảng hãy luôn thêm con số ngay trước và ngay sau mỗi ranh giới.

## Bài 2. Test xoá và hoàn tác

Vuốt chạy ở phần native nên Jest không làm được. Nhưng người dùng trình đọc màn hình cũng không vuốt được, và `transaction-row.tsx` đã có sẵn hành động "Xoá" cho họ từ Phần 5. Test đi bằng cửa đó.

Trong `src/test/app.test.tsx`, import thêm `fireEvent` từ `@testing-library/react-native`, rồi:

```tsx
async function deletePho() {
  const user = await openApp();
  await user.press(screen.getByRole('button', { name: 'Thêm dữ liệu mẫu' }));
  const row = await screen.findByRole('link', { name: /Phở bò/ });
  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
  await screen.findByText('Đã xoá “Phở bò”');
  expect(screen.queryByRole('link', { name: /Phở bò/ })).toBeNull();
  return user;
}

test('xoá rồi hoàn tác', async () => {
  const user = await deletePho();
  await user.press(screen.getByRole('button', { name: 'Hoàn tác' }));

  expect(await screen.findByRole('link', { name: /Phở bò/ })).toBeOnTheScreen();
  expect(screen.queryByText('Đã xoá “Phở bò”')).toBeNull();
});

test('không bấm Hoàn tác thì thanh đó tự biến mất sau 5 giây', async () => {
  await deletePho();
  await act(async () => jest.advanceTimersByTime(4_900));
  expect(screen.getByText('Đã xoá “Phở bò”')).toBeOnTheScreen();
  await act(async () => jest.advanceTimersByTime(100));
  expect(screen.queryByText('Đã xoá “Phở bò”')).toBeNull();
});
```

- `renderRouter` tự bật đồng hồ giả, nên không phải gọi `jest.useFakeTimers()`. `advanceTimersByTime` tua đồng hồ đó đi.
- Kiểm tra cả lúc 4,9 giây. Chỉ kiểm tra ở giây thứ 5 thì một thanh biến mất ngay lập tức cũng đạt.
- Test này còn được thêm một thứ: ai đó xoá mất hành động dành cho trình đọc màn hình thì test trượt.

## Bài 3. Giữ lại một lỗi đã sửa

Thêm vào `src/test/sync.test.ts`:

```ts
test('xoá và hoàn tác trên máy có đồng hồ chạy chậm vẫn tới được máy kia', async () => {
  const [a, slow] = await createTwoPhones();
  await a.ledger().add(PHO);
  await a.sync();
  await slow.sync();
  const [transaction] = slow.ledger().transactions;

  // Đồng hồ máy này chậm một ngày.
  jest.spyOn(Date, 'now').mockReturnValue(Date.now() - 24 * 60 * 60 * 1000);
  await slow.ledger().remove(transaction.id);
  await slow.sync();
  await a.sync();
  expect(a.notes()).toEqual([]);

  await slow.ledger().restore(transaction);
  await slow.sync();
  await a.sync();
  expect(a.notes()).toEqual(['Phở']);
});
```

Rồi làm hỏng code. Trong `src/db/transactions.ts` có hai chỗ dùng `max(..., updated_at + 1)`, một cho xoá và một cho ghi. Bỏ `max` ở từng chỗ, chạy lại, test phải trượt cả hai lần.

Bản đầu tiên của lời giải này chỉ kiểm tra ở cuối, sau khi hoàn tác. Nó bắt được chỗ ghi nhưng bỏ sót chỗ xoá: lệnh xoá không tới được máy kia thì cuối cùng "Phở" vẫn còn, đúng như test mong đợi. Phải làm hỏng code mới thấy. Vì vậy có thêm dòng `expect(a.notes()).toEqual([])` ở giữa.

## Bài 4. CI

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
```

- `npm ci` chứ không phải `npm install`: cài đúng những gì trong `package-lock.json`, và báo lỗi nếu file đó lệch với `package.json`.
- Node từ 22.13 trở lên, vì test dùng `node:sqlite`.
- Repo riêng tư có một số phút chạy miễn phí mỗi tháng, tính riêng với Codespaces. Mỗi lượt này chỉ mất vài phút.

## Bài 5. Bản mới cho người không bao giờ tắt app

`src/hooks/use-update-check.ts`:

```ts
import { checkForUpdateAsync, fetchUpdateAsync, isEnabled } from 'expo-updates';
import { useEffect } from 'react';
import { AppState } from 'react-native';

/** Người dùng chuyển qua lại giữa các app liên tục, không cần hỏi mỗi lần. */
const INTERVAL_MS = 60 * 60 * 1000;

/**
 * expo-updates chỉ tự kiểm tra lúc app được mở từ đầu. Điện thoại nhiều bộ nhớ có thể giữ app sống
 * ở nền cả tuần, và suốt thời gian đó người dùng không nhận được bản mới nào.
 */
export function useUpdateCheck() {
  useEffect(() => {
    // Expo Go và lúc phát triển không hỗ trợ, gọi vào chỉ nhận về lỗi.
    if (__DEV__ || !isEnabled) return;
    // Lần kiểm tra lúc mở app đã do expo-updates lo.
    let checkedAt = Date.now();

    const subscription = AppState.addEventListener('change', async (state) => {
      if (state !== 'active' || Date.now() - checkedAt < INTERVAL_MS) return;
      checkedAt = Date.now();
      try {
        const { isAvailable } = await checkForUpdateAsync();
        // Tải xong thì useUpdates() báo isUpdatePending, và nút trong tab Cài đặt hiện ra.
        if (isAvailable) await fetchUpdateAsync();
      } catch (error) {
        // Mất mạng là chuyện thường. Lần sau quay lại app sẽ thử tiếp.
        console.warn(error);
      }
    });
    return () => subscription.remove();
  }, []);
}
```

Trong `src/app/_layout.tsx`, gọi `useUpdateCheck()` ngay dưới `useSignedIn()`.

`src/test/update-check.test.ts`:

```ts
import { act, renderHook } from '@testing-library/react-native';
import { checkForUpdateAsync, fetchUpdateAsync } from 'expo-updates';
import { AppState, type AppStateStatus } from 'react-native';

import { useUpdateCheck } from '@/hooks/use-update-check';

jest.mock('expo-updates', () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(async () => ({ isAvailable: true })),
  fetchUpdateAsync: jest.fn(async () => ({})),
}));

const HOUR = 60 * 60 * 1000;

test('quay lại app sau hơn một tiếng thì kiểm tra và tải bản mới', async () => {
  // Trong Jest, __DEV__ luôn là true. Hook này lại chỉ làm việc ở bản phát hành.
  jest.replaceProperty(globalThis as { __DEV__?: boolean }, '__DEV__', false);
  jest.useFakeTimers();
  let change!: (state: AppStateStatus) => void;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    change = listener as typeof change;
    return { remove() {} } as ReturnType<typeof AppState.addEventListener>;
  });
  await renderHook(useUpdateCheck);
  const comeBack = () =>
    act(async () => {
      change('background');
      change('active');
    });

  await comeBack();
  expect(checkForUpdateAsync).toHaveBeenCalledTimes(0);

  jest.advanceTimersByTime(HOUR);
  await comeBack();
  await comeBack();
  expect(checkForUpdateAsync).toHaveBeenCalledTimes(1);
  expect(fetchUpdateAsync).toHaveBeenCalledTimes(1);
});
```

Vì sao không tự khởi động lại app khi tải xong? Vì người dùng có thể đang gõ dở một giao dịch. Để họ bấm nút, hoặc đợi lần mở sau.

## Đáp án Tự kiểm tra

1. **Không test nào.** Jest không có bàn phím và không tính bố cục. Chỉ máy thật, hoặc Maestro và Detox chạy trên máy ảo, mới thấy được.
2. Vì phần dễ sai nhất chính là câu SQL. Trả về mảng dựng sẵn thì test chỉ xác nhận cái mảng đó, câu SQL viết sai vẫn đạt.
3. **Chỉ có đổi màu nút.** Thư viện quét mã QR có phần native, còn icon nằm trong file cài đặt. Hai việc đó phải build lại.
4. Bản build trên máy mình ký bằng khoá debug, bản EAS ký bằng khoá khác. Hệ điều hành không cho app ký bằng khoá này đè lên app ký bằng khoá kia, nếu không thì ai cũng giả bản cập nhật được. Gỡ bản cũ là mất toàn bộ sổ và ảnh hoá đơn trên máy đó. Sổ lấy lại được nếu đã đồng bộ, ảnh thì không.
5. Đăng xuất chỉ cần đúng ở máy này, server chưa biết thì token cũng đã bị quên. Xoá tài khoản là lời hứa rằng dữ liệu trên server đã mất. Chưa được server xác nhận mà báo xong là nói sai.
