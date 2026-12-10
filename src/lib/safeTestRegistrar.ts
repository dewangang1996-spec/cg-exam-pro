import type { InMemoryV1Store, ReferenceTestBundle } from './referenceStore.js';
import { validateTestBundle, type TestBundleValidationResult } from './testBundleValidator.js';

export interface SafeRegisterResult {
  registered: boolean;
  validation: TestBundleValidationResult;
}

export function registerValidatedTestBundle(
  store: InMemoryV1Store,
  bundle: ReferenceTestBundle
): SafeRegisterResult {
  const validation = validateTestBundle(bundle);
  if (!validation.valid) {
    return {
      registered: false,
      validation,
    };
  }

  store.registerTest(bundle);
  return {
    registered: true,
    validation,
  };
}
