import { performance } from 'node:perf_hooks';

export const now = (): number => performance.now();

export const logPerformance = (operation: string, startedAt: number, details = {}): void => {
  if (process.env.PERFORMANCE_LOGS !== 'true') return;
  console.info(
    JSON.stringify({
      type: 'performance',
      operation,
      durationMs: Number((performance.now() - startedAt).toFixed(1)),
      ...details
    })
  );
};
