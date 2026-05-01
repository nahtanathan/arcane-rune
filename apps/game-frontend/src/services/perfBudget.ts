interface PerfSample {
  readonly name: string;
  readonly value: number;
}

const PERF_BUDGETS: Record<string, number> = {
  FCP: 2_500,
  LCP: 4_000,
};

export function reportPerfBudgetViolations(samples: readonly PerfSample[]): void {
  for (const sample of samples) {
    const budget = PERF_BUDGETS[sample.name];
    if (budget !== undefined && sample.value > budget) {
      // eslint-disable-next-line no-console
      console.warn(`[perf-budget] ${sample.name} exceeded: ${sample.value}ms > ${budget}ms`);
    }
  }
}

export function initPerfBudgetObserver(): void {
  if (typeof PerformanceObserver === 'undefined') {
    return;
  }

  const samples: PerfSample[] = [];
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.name === 'first-contentful-paint') {
        samples.push({ name: 'FCP', value: entry.startTime });
      }
      if (entry.entryType === 'largest-contentful-paint') {
        samples.push({ name: 'LCP', value: entry.startTime });
      }
    }
    reportPerfBudgetViolations(samples);
  });

  try {
    observer.observe({ type: 'paint', buffered: true });
    observer.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // No-op for browsers that do not support these observers.
  }
}
