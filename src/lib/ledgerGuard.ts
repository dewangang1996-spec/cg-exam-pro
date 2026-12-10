export type LedgerDirection = 'DEBIT' | 'CREDIT';

export type LedgerAccountCode =
  | 'ASSET_GATEWAY_RECEIVABLE'
  | 'ASSET_BANK_MAIN'
  | 'LIABILITY_UNEARNED_REVENUE'
  | 'LIABILITY_GST_OUTPUT'
  | 'LIABILITY_REFUND_PAYABLE'
  | 'LIABILITY_CHARGEBACK_HOLD'
  | 'REVENUE_SUBSCRIPTION_SALES'
  | 'EXPENSE_PROMO_DISCOUNT'
  | 'EXPENSE_GATEWAY_FEE';

export interface LedgerEntryInput {
  accountCode: LedgerAccountCode;
  eventType: string;
  direction: LedgerDirection;
  amountPaise: number;
}

export function assertBalancedEntries(entries: readonly LedgerEntryInput[]): void {
  if (!Array.isArray(entries) || entries.length < 2) {
    throw new Error('UNBALANCED_LEDGER_GROUP: at least two entries are required');
  }

  let debits = 0;
  let credits = 0;

  for (const entry of entries) {
    if (!Number.isInteger(entry.amountPaise) || entry.amountPaise <= 0) {
      throw new Error(
        `INVALID_LEDGER_AMOUNT: account=${entry.accountCode}, amountPaise=${entry.amountPaise}`
      );
    }
    if (entry.direction === 'DEBIT') {
      debits += entry.amountPaise;
    } else if (entry.direction === 'CREDIT') {
      credits += entry.amountPaise;
    } else {
      throw new Error(`INVALID_LEDGER_DIRECTION: ${String(entry.direction)}`);
    }
  }

  if (debits <= 0 || debits !== credits) {
    throw new Error(`UNBALANCED_LEDGER_GROUP: debits=${debits}, credits=${credits}`);
  }
}
