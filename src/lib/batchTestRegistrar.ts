import type { InMemoryV1Store, ReferenceTestBundle } from './referenceStore.js';
import { registerValidatedTestBundle, type SafeRegisterResult } from './safeTestRegistrar.js';

export interface BatchRegisterReport {
  totalProcessed: number;
  registeredCount: number;
  rejectedCount: number;
  resultsByTestId: Record<string, SafeRegisterResult>;
}

export function registerTestBundleBatch(
  store: InMemoryV1Store,
  bundles: ReferenceTestBundle[]
): BatchRegisterReport {
  const resultsByTestId: Record<string, SafeRegisterResult> = {};
  let registeredCount = 0;
  let rejectedCount = 0;

  for (const bundle of bundles) {
    const outcome = registerValidatedTestBundle(store, bundle);
    const key = bundle.testId || 'unknown_test';
    resultsByTestId[key] = outcome;

    if (outcome.registered) {
      registeredCount += 1;
    } else {
      rejectedCount += 1;
    }
  }

  return {
    totalProcessed: bundles.length,
    registeredCount,
    rejectedCount,
    resultsByTestId,
  };
}
