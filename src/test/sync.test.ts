import type { TransactionDraft } from '@/store/transactions';
import type { SignInResponse } from '@/types/api';

/**
 * Hai chiếc điện thoại và một server, tất cả là code thật, chạy trong cùng một tiến trình. Chỉ có
 * sợi dây mạng ở giữa là giả, nhờ vậy test tự rút dây ra được bất cứ lúc nào.
 */

const ACCOUNT = { email: 'an@example.com', password: 'mat-khau-dai' };
const PHO: TransactionDraft = {
  type: 'expense',
  amount: 45_000,
  categoryId: 'food',
  note: 'Phở',
  occurredAt: '2026-12-23T05:00:00.000Z',
  receipt: null,
};

type Handler = (request: Request) => Response | Promise<Response>;
let server: Record<string, Handler>;
let online: boolean;

beforeEach(() => {
  online = true;
  process.env.SERVER_DATABASE = ':memory:';
  // Quên kết nối của test trước, để server mở một database mới.
  Reflect.deleteProperty(globalThis, 'serverDatabase');

  const users = require('@/app/api/users+api') as typeof import('@/app/api/users+api');
  const session = require('@/app/api/session+api') as typeof import('@/app/api/session+api');
  const sync = require('@/app/api/sync+api') as typeof import('@/app/api/sync+api');
  server = {
    'POST /api/users': users.POST,
    'DELETE /api/users': users.DELETE,
    'POST /api/session': session.POST,
    'POST /api/sync': sync.POST,
  };
});

/** Sợi dây mạng: đưa request thẳng vào hàm xử lý của server, không qua cổng hay HTTP nào cả. */
const network: typeof fetch = async (path, init) => {
  if (!online) throw new TypeError('Network request failed');
  const handle = server[`${init?.method} ${path}`];
  try {
    return await handle(new Request(`http://server.test${path}`, init));
  } catch (thrown) {
    // Expo Router cũng làm thế này: Response được throw là câu trả lời.
    if (thrown instanceof Response) return thrown;
    throw thrown;
  }
};

/** Mỗi máy nạp riêng một bộ module, nên có database, store và phiên đăng nhập của riêng nó. */
function createPhone() {
  let phone!: ReturnType<typeof loadApp>;
  jest.isolateModules(() => {
    phone = loadApp();
  });
  // Sau khi nạp app, vì Expo cài fetch của riêng nó mỗi lần được nạp.
  globalThis.fetch = network;
  return phone;
}

function loadApp() {
  const { api } = require('@/lib/api') as typeof import('@/lib/api');
  const { syncTransactions } = require('@/lib/sync') as typeof import('@/lib/sync');
  const { useSession } = require('@/store/session') as typeof import('@/store/session');
  const { useTransactions } =
    require('@/store/transactions') as typeof import('@/store/transactions');

  return {
    ledger: () => useTransactions.getState(),
    session: () => useSession.getState(),
    notes: () => useTransactions.getState().transactions.map(({ note }) => note),
    signIn: async (path: '/users' | '/session') => {
      const body = { ...ACCOUNT, device: 'Máy thử' };
      const { user, token } = await api<SignInResponse>(path, { method: 'POST', body });
      await useTransactions.getState().changeOwner(user, 'keep');
      await useSession.getState().signIn(user, token);
    },
    sync: () => syncTransactions(useSession.getState().session!.user.id),
  };
}

async function createTwoPhones() {
  const a = createPhone();
  const b = createPhone();
  await a.signIn('/users');
  await b.signIn('/session');
  return [a, b] as const;
}

test('ghi ở máy này, thấy ở máy kia', async () => {
  const [a, b] = await createTwoPhones();
  await a.ledger().add(PHO);
  await a.sync();
  await b.sync();

  expect(b.ledger().transactions).toEqual(a.ledger().transactions);
  expect(a.ledger().pending).toBe(0);
});

test('mất mạng vẫn ghi được, có mạng lại thì gửi đi', async () => {
  const [a, b] = await createTwoPhones();
  online = false;
  await a.ledger().add(PHO);
  await expect(a.sync()).rejects.toThrow('Không kết nối được máy chủ.');
  expect(a.notes()).toEqual(['Phở']);
  expect(a.ledger().pending).toBe(1);

  online = true;
  await a.sync();
  await b.sync();
  expect(b.notes()).toEqual(['Phở']);
});

test('server đã nhận nhưng câu trả lời bị rơi: gửi lại không sinh ra hai giao dịch', async () => {
  const [a, b] = await createTwoPhones();
  await a.ledger().add(PHO);

  const receive = server['POST /api/sync'];
  server['POST /api/sync'] = async (request) => {
    await receive(request);
    throw new TypeError('Network request failed');
  };
  await expect(a.sync()).rejects.toThrow();
  server['POST /api/sync'] = receive;

  await a.sync();
  await b.sync();
  expect(b.notes()).toEqual(['Phở']);
});

test('hai máy cùng sửa một giao dịch thì bản sửa sau thắng, dù được gửi lên trước', async () => {
  const [a, b] = await createTwoPhones();
  await a.ledger().add(PHO);
  await a.sync();
  await b.sync();
  const [{ id }] = a.ledger().transactions;

  const clock = jest.spyOn(Date, 'now');
  clock.mockReturnValue(Date.parse('2030-01-01T10:00:00Z'));
  await a.ledger().update(id, { ...PHO, note: 'Sửa trước' });
  clock.mockReturnValue(Date.parse('2030-01-01T10:05:00Z'));
  await b.ledger().update(id, { ...PHO, note: 'Sửa sau' });
  clock.mockRestore();

  await b.sync();
  await a.sync();
  await b.sync();
  expect([a.notes(), b.notes()]).toEqual([['Sửa sau'], ['Sửa sau']]);
});

test('xoá ở máy này thì máy kia cũng mất', async () => {
  const [a, b] = await createTwoPhones();
  await a.ledger().add(PHO);
  await a.sync();
  await b.sync();

  await b.ledger().remove(b.ledger().transactions[0].id);
  await b.sync();
  await a.sync();
  expect(a.notes()).toEqual([]);
});

test('xoá tài khoản: server không còn gì, sổ trên máy vẫn còn', async () => {
  const [a, b] = await createTwoPhones();
  await a.ledger().add(PHO);
  await a.sync();
  await a.session().deleteAccount();

  expect(a.session().session).toBeNull();
  expect(a.notes()).toEqual(['Phở']);
  // Máy kia bị đăng xuất, và tài khoản không còn để đăng nhập lại.
  await expect(b.sync()).rejects.toMatchObject({ status: 401 });
  await expect(b.signIn('/session')).rejects.toMatchObject({ status: 401 });

  // Tạo lại bằng đúng email đó thì được một sổ trống, không phải sổ cũ.
  await b.signIn('/users');
  await b.sync();
  expect(b.notes()).toEqual([]);
});

test('mất mạng lúc xoá tài khoản thì vẫn còn đăng nhập để thử lại', async () => {
  const [a] = await createTwoPhones();
  online = false;
  await expect(a.session().deleteAccount()).rejects.toThrow('Không kết nối được máy chủ.');
  expect(a.session().session?.token).toBeTruthy();
});
