import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export interface EquipmentRentalVsPurchaseInput {
  purchasePrice: number;
  isFinanced: boolean;
  downPaymentAmount: number;
  loanAprPct: number;
  loanTermMonths: number;
  ownershipMonths: number;
  expectedUtilizationDaysPerMonth: number;
  rentalRatePerDay: number;
  rentalEventsPerMonth: number;
  rentalDeliveryFeePerEvent: number;
  estimatedResaleValue: number;
  monthlyMaintenanceCost: number;
  monthlyInsuranceAndStorageCost: number;
  monthlyTransportCost: number;
  opportunityCostAprPct: number; // Time value of money on net invested equity
}

export interface EquipmentRentalVsPurchaseResult {
  financedPrincipal: number;
  monthlyLoanPayment: number;
  totalInterestPaidInPeriod: number;
  remainingLoanBalanceAtEnd: number;
  netDepreciationCost: number; // Purchase price - resale value (never double-counted with purchase price)
  totalOperatingOwnershipCost: number;
  opportunityCostAmount: number;
  totalNetOwnershipCost: number;
  totalRentalDays: number;
  totalRentalRateCost: number;
  totalRentalDeliveryFees: number;
  totalRentalCost: number;
  netAdvantageBuying: number; // Positive => Buying saves money vs Renting
  recommendedOption: 'purchase' | 'rental' | 'even';
  breakEvenDaysPerMonth: number | null;
  breakEvenTotalDays: number | null;
  isValid: boolean;
  errorMessage?: string;
}

function invalidEquipResult(errorMessage: string): EquipmentRentalVsPurchaseResult {
  return {
    financedPrincipal: 0,
    monthlyLoanPayment: 0,
    totalInterestPaidInPeriod: 0,
    remainingLoanBalanceAtEnd: 0,
    netDepreciationCost: 0,
    totalOperatingOwnershipCost: 0,
    opportunityCostAmount: 0,
    totalNetOwnershipCost: 0,
    totalRentalDays: 0,
    totalRentalRateCost: 0,
    totalRentalDeliveryFees: 0,
    totalRentalCost: 0,
    netAdvantageBuying: 0,
    recommendedOption: 'even',
    breakEvenDaysPerMonth: null,
    breakEvenTotalDays: null,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 22: Equipment Rental vs. Purchase Calculator
 * Computes net capital depreciation (Purchase Price - Resale Value) + actual loan interest + operating costs + optional TVM opportunity cost,
 * guaranteeing purchase price and depreciation are never double-counted.
 */
export function calculateEquipmentRentalVsPurchase(input: EquipmentRentalVsPurchaseInput): EquipmentRentalVsPurchaseResult {
  const values = [
    input.purchasePrice,
    input.downPaymentAmount,
    input.loanAprPct,
    input.loanTermMonths,
    input.ownershipMonths,
    input.expectedUtilizationDaysPerMonth,
    input.rentalRatePerDay,
    input.rentalEventsPerMonth,
    input.rentalDeliveryFeePerEvent,
    input.estimatedResaleValue,
    input.monthlyMaintenanceCost,
    input.monthlyInsuranceAndStorageCost,
    input.monthlyTransportCost,
    input.opportunityCostAprPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidEquipResult('One or more inputs exceed the safe currency range.');
  }
  if (input.purchasePrice <= 0) {
    return invalidEquipResult('Equipment purchase price must be greater than zero.');
  }
  if (input.ownershipMonths < 1 || !Number.isInteger(input.ownershipMonths)) {
    return invalidEquipResult('Comparison ownership period must be at least 1 whole month.');
  }
  if (input.isFinanced) {
    if (input.downPaymentAmount < 0 || input.downPaymentAmount > input.purchasePrice) {
      return invalidEquipResult('Down payment must be between $0 and the purchase price.');
    }
    if (input.loanTermMonths < 1 || !Number.isInteger(input.loanTermMonths)) {
      return invalidEquipResult('Loan term must be at least 1 whole month when financed.');
    }
    if (input.loanAprPct < 0 || input.loanAprPct > 100) {
      return invalidEquipResult('Loan APR must be between 0% and 100%.');
    }
  }
  if (
    input.expectedUtilizationDaysPerMonth < 0 ||
    input.expectedUtilizationDaysPerMonth > 31 ||
    input.rentalRatePerDay < 0 ||
    input.rentalEventsPerMonth < 0 ||
    input.rentalDeliveryFeePerEvent < 0 ||
    input.estimatedResaleValue < 0 ||
    input.monthlyMaintenanceCost < 0 ||
    input.monthlyInsuranceAndStorageCost < 0 ||
    input.monthlyTransportCost < 0 ||
    input.opportunityCostAprPct < 0
  ) {
    return invalidEquipResult('Utilization, rates, resale value, and costs cannot be negative.');
  }

  let financedPrincipal = 0;
  let monthlyLoanPaymentRaw = 0;
  let totalInterestPaidRaw = 0;
  let remainingLoanBalanceRaw = 0;

  if (input.isFinanced && input.purchasePrice > input.downPaymentAmount) {
    financedPrincipal = roundCurrency(input.purchasePrice - input.downPaymentAmount);
    const monthlyRate = input.loanAprPct / 100 / 12;
    const n = input.loanTermMonths;

    if (monthlyRate === 0) {
      monthlyLoanPaymentRaw = financedPrincipal / n;
    } else {
      const factor = Math.pow(1 + monthlyRate, n);
      monthlyLoanPaymentRaw = (financedPrincipal * monthlyRate * factor) / (factor - 1);
    }

    let balance = financedPrincipal;
    const activeMonths = Math.min(input.ownershipMonths, n);
    for (let m = 0; m < activeMonths; m += 1) {
      const interestForMonth = balance * monthlyRate;
      const principalPaid = Math.min(balance, monthlyLoanPaymentRaw - interestForMonth);
      totalInterestPaidRaw += interestForMonth;
      balance = Math.max(0, balance - principalPaid);
    }
    remainingLoanBalanceRaw = balance;
  }

  const netDepreciationRaw = input.purchasePrice - input.estimatedResaleValue;
  const totalOperatingRaw = input.ownershipMonths * (
    input.monthlyMaintenanceCost +
    input.monthlyInsuranceAndStorageCost +
    input.monthlyTransportCost
  );

  // Simple time-value-of-money opportunity cost on average net equity committed
  const averageTiedUpCapital = input.isFinanced
    ? (input.downPaymentAmount + Math.max(0, input.estimatedResaleValue - remainingLoanBalanceRaw)) / 2
    : (input.purchasePrice + input.estimatedResaleValue) / 2;
  const opportunityCostRaw = Math.max(0, averageTiedUpCapital) * (input.opportunityCostAprPct / 100) * (input.ownershipMonths / 12);

  const netDepreciationCost = roundCurrency(netDepreciationRaw);
  const totalInterestPaidInPeriod = roundCurrency(totalInterestPaidRaw);
  const totalOperatingOwnershipCost = roundCurrency(totalOperatingRaw);
  const opportunityCostAmount = roundCurrency(opportunityCostRaw);
  const totalNetOwnershipCost = roundCurrency(
    netDepreciationCost +
    totalInterestPaidInPeriod +
    totalOperatingOwnershipCost +
    opportunityCostAmount
  );

  const totalRentalDays = roundPrecision(input.ownershipMonths * input.expectedUtilizationDaysPerMonth, 2);
  const totalRentalRateCost = roundCurrency(totalRentalDays * input.rentalRatePerDay);
  const totalRentalDeliveryFees = roundCurrency(input.ownershipMonths * input.rentalEventsPerMonth * input.rentalDeliveryFeePerEvent);
  const totalRentalCost = roundCurrency(totalRentalRateCost + totalRentalDeliveryFees);

  const netAdvantageBuying = roundCurrency(totalRentalCost - totalNetOwnershipCost);
  const recommendedOption = netAdvantageBuying > 0.01 ? 'purchase' : netAdvantageBuying < -0.01 ? 'rental' : 'even';

  let breakEvenTotalDays: number | null = null;
  let breakEvenDaysPerMonth: number | null = null;
  if (input.rentalRatePerDay > 0) {
    const netOwnershipExDelivery = Math.max(0, totalNetOwnershipCost - totalRentalDeliveryFees);
    breakEvenTotalDays = roundPrecision(netOwnershipExDelivery / input.rentalRatePerDay, 1);
    breakEvenDaysPerMonth = roundPrecision(breakEvenTotalDays / input.ownershipMonths, 2);
  }

  return {
    financedPrincipal,
    monthlyLoanPayment: roundCurrency(monthlyLoanPaymentRaw),
    totalInterestPaidInPeriod,
    remainingLoanBalanceAtEnd: roundCurrency(remainingLoanBalanceRaw),
    netDepreciationCost,
    totalOperatingOwnershipCost,
    opportunityCostAmount,
    totalNetOwnershipCost,
    totalRentalDays,
    totalRentalRateCost,
    totalRentalDeliveryFees,
    totalRentalCost,
    netAdvantageBuying,
    recommendedOption,
    breakEvenDaysPerMonth,
    breakEvenTotalDays,
    isValid: true,
  };
}
