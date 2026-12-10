export const TAKEOVER_WINDOW_MS = 3000;

export type AttemptStatus =
  | 'IN_PROGRESS'
  | 'PAUSED_BY_ADMIN'
  | 'SUBMITTING'
  | 'SUBMITTED'
  | 'AUTO_SUBMITTED'
  | 'FLAGGED'
  | 'DISQUALIFIED'
  | 'VOID';

export interface AttemptLeaseState {
  attemptId: string;
  status: AttemptStatus;
  sessionEpoch: number;
  activeDeviceId: string;
  leaseExpiresAtMs: number;
  takeoverPendingForDevice: string | null;
  takeoverInitiatedAtMs: number | null;
  takeoverDeadlineMs: number | null;
  lastDeviceSyncAtMs: number;
  hasUnsyncedTakeoverWarning: boolean;
}

export interface TakeoverInitiateResult {
  httpStatus: 202;
  code: 'TAKEOVER_PENDING';
  confirmAfterMs: number;
  nextState: AttemptLeaseState;
}

export interface TakeoverConfirmResult {
  httpStatus: 200;
  code: 'TAKEOVER_CONFIRMED';
  nextState: AttemptLeaseState;
}

export function assertActiveDeviceEpoch(
  state: AttemptLeaseState,
  requestDeviceId: string,
  requestSessionEpoch: number,
  nowMs: number
): void {
  if (state.status === 'PAUSED_BY_ADMIN') {
    throw new Error('EXAM_PAUSED: attempt is currently paused by administrator');
  }
  if (state.status !== 'IN_PROGRESS') {
    throw new Error(`ATTEMPT_NOT_ACTIVE: current status is ${state.status}`);
  }
  if (!Number.isInteger(requestSessionEpoch) || requestSessionEpoch !== state.sessionEpoch) {
    throw new Error(
      `EPOCH_CONFLICT: expected sessionEpoch=${state.sessionEpoch}, got=${requestSessionEpoch}`
    );
  }
  if (state.activeDeviceId !== requestDeviceId) {
    throw new Error(
      `DEVICE_CONFLICT: activeDeviceId=${state.activeDeviceId}, requestDeviceId=${requestDeviceId}`
    );
  }
  if (state.leaseExpiresAtMs <= nowMs) {
    throw new Error('LEASE_EXPIRED: attempt device lease has expired');
  }
}

export function initiateDeviceTakeover(
  state: AttemptLeaseState,
  targetDeviceId: string,
  nowMs: number,
  leaseDurationMs = 60000
): TakeoverInitiateResult {
  if (state.status !== 'IN_PROGRESS') {
    throw new Error(`ATTEMPT_NOT_ACTIVE: cannot takeover attempt in status ${state.status}`);
  }
  if (!targetDeviceId || targetDeviceId.trim().length === 0) {
    throw new Error('INVALID_DEVICE_ID: targetDeviceId is required');
  }
  if (state.activeDeviceId === targetDeviceId) {
    throw new Error('SAME_DEVICE_TAKEOVER: targetDeviceId is already the active device');
  }

  const deadlineMs = nowMs + TAKEOVER_WINDOW_MS;
  const nextState: AttemptLeaseState = {
    ...state,
    takeoverPendingForDevice: targetDeviceId,
    takeoverInitiatedAtMs: nowMs,
    takeoverDeadlineMs: deadlineMs,
    leaseExpiresAtMs: Math.max(state.leaseExpiresAtMs, deadlineMs + leaseDurationMs),
  };

  return {
    httpStatus: 202,
    code: 'TAKEOVER_PENDING',
    confirmAfterMs: TAKEOVER_WINDOW_MS + 100,
    nextState,
  };
}

export function confirmDeviceTakeover(
  state: AttemptLeaseState,
  targetDeviceId: string,
  nowMs: number,
  leaseDurationMs = 60000
): TakeoverConfirmResult {
  if (state.status !== 'IN_PROGRESS') {
    throw new Error(`ATTEMPT_NOT_ACTIVE: cannot confirm takeover in status ${state.status}`);
  }
  if (state.takeoverPendingForDevice !== targetDeviceId || state.takeoverDeadlineMs === null) {
    throw new Error('TAKEOVER_NOT_PENDING: no matching pending takeover for this device');
  }
  if (nowMs < state.takeoverDeadlineMs) {
    throw new Error(
      `TAKEOVER_WINDOW_ACTIVE: wait until takeoverDeadlineMs=${state.takeoverDeadlineMs}`
    );
  }

  const initiatedAt = state.takeoverInitiatedAtMs ?? nowMs;
  const hadUnsyncedFlush = state.lastDeviceSyncAtMs < initiatedAt;

  const nextState: AttemptLeaseState = {
    ...state,
    sessionEpoch: state.sessionEpoch + 1,
    activeDeviceId: targetDeviceId,
    takeoverPendingForDevice: null,
    takeoverInitiatedAtMs: null,
    takeoverDeadlineMs: null,
    leaseExpiresAtMs: nowMs + leaseDurationMs,
    hasUnsyncedTakeoverWarning: state.hasUnsyncedTakeoverWarning || hadUnsyncedFlush,
  };

  return {
    httpStatus: 200,
    code: 'TAKEOVER_CONFIRMED',
    nextState,
  };
}
