import { useEffect, useState } from 'react';

import { useTransactions } from '@/store/transactions';

type Status = 'loading' | 'ready' | 'error';

/** Mở database và nạp giao dịch lúc app khởi động. */
export function useLoadTransactions() {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);
  const load = useTransactions((state) => state.load);

  useEffect(() => {
    load().then(
      () => setStatus('ready'),
      (error) => {
        console.error(error);
        setStatus('error');
      },
    );
  }, [load, attempt]);

  const retry = () => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  };

  return { status, retry };
}
