import { MAX_SAFE_CURRENCY, roundCurrency, safeDivide } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type PaymentValueMode = 'percentage' | 'fixed';

export interface PaymentMilestoneInput {
  id: string;
  label: string;
  mode: PaymentValueMode;
  value: number;
}

export interface PaymentScheduleInput {
  totalContractValue: number;
  priorPaymentsReceived: number;
  depositMode: PaymentValueMode;
  depositValue: number;
  retainagePct: number;
  milestones: PaymentMilestoneInput[];
}

export interface ScheduledPaymentRow {
  id: string;
  label: string;
  grossAmount: number;
  retainageWithheld: number;
  netPayableAmount: number;
  pctOfContract: number;
  isFinalBalance?: boolean;
}

export interface PaymentScheduleResult {
  totalContractValue: number;
  priorPaymentsReceived: number;
  remainingBalanceToSchedule: number;
  depositAmount: number;
  progressMilestonesTotal: number;
  finalCompletionGrossAmount: number;
  totalRetainageWithheld: number;
  finalRetainageReleaseAmount: number;
  scheduledRows: ScheduledPaymentRow[];
  totalScheduledGross: number;
  totalScheduledNetPlusRelease: number;
  overAllocatedAmount: number;
  exceedsAvailableBalance: boolean;
  isValid: boolean;
  errorMessage?: string;
}

function invalidScheduleResult(errorMessage: string): PaymentScheduleResult {
  return {
    totalContractValue: 0,
    priorPaymentsReceived: 0,
    remainingBalanceToSchedule: 0,
    depositAmount: 0,
    progressMilestonesTotal: 0,
    finalCompletionGrossAmount: 0,
    totalRetainageWithheld: 0,
    finalRetainageReleaseAmount: 0,
    scheduledRows: [],
    totalScheduledGross: 0,
    totalScheduledNetPlusRelease: 0,
    overAllocatedAmount: 0,
    exceedsAvailableBalance: false,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 26: Contractor Deposit & Payment Schedule Calculator
 * Reconciles prior payments, deposits, milestones, optional retainage, and final balance strictly to contract value.
 */
export function calculatePaymentSchedule(input: PaymentScheduleInput): PaymentScheduleResult {
  const milestones = input.milestones || [];
  const values = [
    input.totalContractValue,
    input.priorPaymentsReceived,
    input.depositValue,
    input.retainagePct,
    ...milestones.map(m => m.value),
  ];

  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidScheduleResult('One or more inputs exceed the safe currency range.');
  }
  if (input.totalContractValue <= 0) {
    return invalidScheduleResult('Total contract value must be greater than zero.');
  }
  if (
    input.priorPaymentsReceived < 0 ||
    input.depositValue < 0 ||
    input.retainagePct < 0 ||
    input.retainagePct > 100 ||
    milestones.some(m => m.value < 0)
  ) {
    return invalidScheduleResult('Payments, milestones, and retainage (0–100%) cannot be negative.');
  }

  const totalContractValue = roundCurrency(input.totalContractValue);
  const priorPaymentsReceived = roundCurrency(input.priorPaymentsReceived);
  if (priorPaymentsReceived > totalContractValue) {
    return invalidScheduleResult('Prior payments received cannot exceed the total contract value.');
  }

  const remainingBalanceToSchedule = roundCurrency(totalContractValue - priorPaymentsReceived);
  const depositAmount = input.depositMode === 'percentage'
    ? roundCurrency(totalContractValue * (input.depositValue / 100))
    : roundCurrency(input.depositValue);

  const scheduledRows: ScheduledPaymentRow[] = [];
  if (depositAmount > 0) {
    scheduledRows.push({
      id: 'deposit',
      label: 'Initial Deposit / Mobilization',
      grossAmount: depositAmount,
      retainageWithheld: 0, // Retainage normally applies to completed progress work, not upfront deposit
      netPayableAmount: depositAmount,
      pctOfContract: roundCurrency(safeDivide(depositAmount, totalContractValue, 0) * 100),
    });
  }

  let progressMilestonesTotal = 0;
  let totalRetainageWithheld = 0;

  for (const m of milestones) {
    const grossAmount = m.mode === 'percentage'
      ? roundCurrency(totalContractValue * (m.value / 100))
      : roundCurrency(m.value);
    const retainageWithheld = roundCurrency(grossAmount * (input.retainagePct / 100));
    const netPayableAmount = roundCurrency(grossAmount - retainageWithheld);

    progressMilestonesTotal = roundCurrency(progressMilestonesTotal + grossAmount);
    totalRetainageWithheld = roundCurrency(totalRetainageWithheld + retainageWithheld);

    if (grossAmount > 0) {
      scheduledRows.push({
        id: m.id,
        label: m.label || 'Progress Milestone',
        grossAmount,
        retainageWithheld,
        netPayableAmount,
        pctOfContract: roundCurrency(safeDivide(grossAmount, totalContractValue, 0) * 100),
      });
    }
  }

  const allocatedGross = roundCurrency(depositAmount + progressMilestonesTotal);
  const overAllocatedAmount = allocatedGross > remainingBalanceToSchedule
    ? roundCurrency(allocatedGross - remainingBalanceToSchedule)
    : 0;
  const exceedsAvailableBalance = overAllocatedAmount > 0;

  const finalCompletionGrossAmount = roundCurrency(Math.max(0, remainingBalanceToSchedule - allocatedGross));
  if (finalCompletionGrossAmount > 0 || totalRetainageWithheld > 0) {
    scheduledRows.push({
      id: 'final',
      label: totalRetainageWithheld > 0 ? 'Final Completion + Retainage Release' : 'Final Completion Payment',
      grossAmount: finalCompletionGrossAmount,
      retainageWithheld: -totalRetainageWithheld, // Released back to contractor
      netPayableAmount: roundCurrency(finalCompletionGrossAmount + totalRetainageWithheld),
      pctOfContract: roundCurrency(safeDivide(finalCompletionGrossAmount, totalContractValue, 0) * 100),
      isFinalBalance: true,
    });
  }

  const totalScheduledGross = roundCurrency(allocatedGross + finalCompletionGrossAmount);
  const totalScheduledNetPlusRelease = roundCurrency(
    scheduledRows.reduce((sum, r) => sum + r.netPayableAmount, 0)
  );

  return {
    totalContractValue,
    priorPaymentsReceived,
    remainingBalanceToSchedule,
    depositAmount,
    progressMilestonesTotal,
    finalCompletionGrossAmount,
    totalRetainageWithheld,
    finalRetainageReleaseAmount: totalRetainageWithheld,
    scheduledRows,
    totalScheduledGross,
    totalScheduledNetPlusRelease,
    overAllocatedAmount,
    exceedsAvailableBalance,
    isValid: true,
  };
}
