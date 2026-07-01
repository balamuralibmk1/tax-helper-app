/**
 * Indian Income Tax Calculator for FY 2025-26 (AY 2026-27)
 * Implements Old Regime and New Regime tax calculations including capital gains.
 */

export interface TaxInput {
  grossSalary: number;
  exemptions: {
    hra: number;
    lta: number;
    otherExemptions: number;
  };
  deductions: {
    section80C: number; // max 1.5L
    section80D: number; // health insurance
    section80CCD1B: number; // NPS self (max 50k)
    section80CCD2: number; // NPS employer
    otherDeductions: number; // 80G, 80E, etc.
  };
  capitalGains: {
    stcgEquity: number; // taxed at 20%
    ltcgEquity: number; // taxed at 12.5% (exemption 1.25L)
    otherGains: number; // taxed at slab/other rates
  };
  otherIncome: number; // interest, dividends, etc.
}

export interface TaxBreakdown {
  regime: 'OLD' | 'NEW';
  grossSalary: number;
  standardDeduction: number;
  exemptionsTotal: number;
  deductionsTotal: number;
  otherIncome: number;
  salaryIncomeChargeable: number;
  capitalGainsTotal: number;
  totalTaxableIncome: number;
  slabTax: number;
  stcgTax: number;
  ltcgTax: number;
  preCessTax: number;
  rebate87A: number;
  cess: number;
  surcharge: number;
  totalTaxPayable: number;
}

export interface TaxComparison {
  oldRegime: TaxBreakdown;
  newRegime: TaxBreakdown;
  recommendedRegime: 'OLD' | 'NEW';
  taxDifference: number; // absolute difference
}

/**
 * Calculates tax under Old Regime for FY 2025-26
 */
export function calculateOldRegime(input: TaxInput): TaxBreakdown {
  const grossSalary = input.grossSalary;
  const standardDeduction = grossSalary > 0 ? 50000 : 0; // Old Regime standard deduction is 50k
  
  // Under Old Regime, HRA and LTA are allowed as exemptions
  const exemptionsTotal = input.exemptions.hra + input.exemptions.lta + input.exemptions.otherExemptions;
  
  // Deductions u/s 16: Standard deduction + Professional Tax (assumed 0 here)
  const salaryIncomeChargeable = Math.max(0, grossSalary - standardDeduction - exemptionsTotal);
  
  // Chapter VI-A Deductions
  const sec80C = Math.min(150000, input.deductions.section80C);
  const sec80D = input.deductions.section80D;
  const sec80CCD1B = Math.min(50000, input.deductions.section80CCD1B);
  const sec80CCD2 = input.deductions.section80CCD2; // NPS employer
  const otherDeductions = input.deductions.otherDeductions;
  
  const deductionsTotal = sec80C + sec80D + sec80CCD1B + sec80CCD2 + otherDeductions;
  
  // Capital Gains
  const stcg = input.capitalGains.stcgEquity;
  const ltcg = input.capitalGains.ltcgEquity;
  const capitalGainsTotal = stcg + ltcg + input.capitalGains.otherGains;
  
  // Total Taxable Income excluding capital gains (which are taxed at special rates)
  const generalIncome = Math.max(0, salaryIncomeChargeable + input.otherIncome - deductionsTotal);
  const totalTaxableIncome = generalIncome + capitalGainsTotal;
  
  // 1. Calculate Slab Tax on general income
  let slabTax = 0;
  if (generalIncome <= 250000) {
    slabTax = 0;
  } else if (generalIncome <= 500000) {
    slabTax = (generalIncome - 250000) * 0.05;
  } else if (generalIncome <= 1000000) {
    slabTax = 12500 + (generalIncome - 500000) * 0.20;
  } else {
    slabTax = 12500 + 100000 + (generalIncome - 1000000) * 0.30;
  }
  
  // 2. Calculate Capital Gains Tax (Same for both regimes)
  const stcgTax = stcg * 0.20; // STCG is 20% u/s 111A for FY 2025-26
  
  // LTCG gets an exemption of 1.25L for FY 2025-26 (Budget 2024 revised)
  const ltcgExemptAmount = 125000;
  const taxableLtcg = Math.max(0, ltcg - ltcgExemptAmount);
  const ltcgTax = taxableLtcg * 0.125; // LTCG is 12.5% u/s 112A
  
  const otherGainsTax = input.capitalGains.otherGains * 0.20; // assumed rate or slab equivalent
  const totalSpecialTax = stcgTax + ltcgTax + otherGainsTax;
  
  let preCessTax = slabTax + totalSpecialTax;
  
  // 3. Rebate u/s 87A (Old Regime: Income <= 5L, rebate up to 12.5k)
  // For Old Regime, rebate applies to total taxable income (including capital gains u/s 111A and 112A, but not 112A generally - however standard simplified rule is on total income <= 5L)
  let rebate87A = 0;
  if (totalTaxableIncome <= 500000) {
    rebate87A = Math.min(slabTax, 12500); // 87A rebate does not apply to LTCG u/s 112A
  }
  
  preCessTax = Math.max(0, preCessTax - rebate87A);
  
  // 4. Surcharge (Simplified for normal income thresholds: >50L = 10%, >1C = 15%, etc.)
  let surcharge = 0;
  if (totalTaxableIncome > 5000000 && totalTaxableIncome <= 10000000) {
    surcharge = preCessTax * 0.10;
  } else if (totalTaxableIncome > 10000000) {
    surcharge = preCessTax * 0.15;
  }
  
  // 5. Cess (4% of Tax + Surcharge)
  const cess = (preCessTax + surcharge) * 0.04;
  
  const totalTaxPayable = Math.round(preCessTax + surcharge + cess);
  
  return {
    regime: 'OLD',
    grossSalary,
    standardDeduction,
    exemptionsTotal,
    deductionsTotal,
    otherIncome: input.otherIncome,
    salaryIncomeChargeable,
    capitalGainsTotal,
    totalTaxableIncome,
    slabTax,
    stcgTax,
    ltcgTax,
    preCessTax,
    rebate87A,
    cess,
    surcharge,
    totalTaxPayable
  };
}

/**
 * Calculates tax under New Regime for FY 2025-26 (Revised Slabs)
 */
export function calculateNewRegime(input: TaxInput): TaxBreakdown {
  const grossSalary = input.grossSalary;
  const standardDeduction = grossSalary > 0 ? 75000 : 0; // New Regime standard deduction is 75k for FY 2025-26
  
  // Under New Regime, HRA and LTA exemptions are NOT allowed
  const exemptionsTotal = 0;
  
  const salaryIncomeChargeable = Math.max(0, grossSalary - standardDeduction);
  
  // Under New Regime, only 80CCD(2) (Employer NPS) is allowed. 80C, 80D, 80CCD(1B) are NOT allowed.
  const deductionsTotal = input.deductions.section80CCD2;
  
  // Capital Gains
  const stcg = input.capitalGains.stcgEquity;
  const ltcg = input.capitalGains.ltcgEquity;
  const capitalGainsTotal = stcg + ltcg + input.capitalGains.otherGains;
  
  // Total taxable income excluding capital gains
  const generalIncome = Math.max(0, salaryIncomeChargeable + input.otherIncome - deductionsTotal);
  const totalTaxableIncome = generalIncome + capitalGainsTotal;
  
  // 1. Calculate Slab Tax on general income (FY 2025-26 slabs: 4L, 8L, 12L, 16L, 20L, 24L)
  let slabTax = 0;
  if (generalIncome <= 400000) {
    slabTax = 0;
  } else if (generalIncome <= 800000) {
    slabTax = (generalIncome - 400000) * 0.05;
  } else if (generalIncome <= 1200000) {
    slabTax = 20000 + (generalIncome - 800000) * 0.10;
  } else if (generalIncome <= 1600000) {
    slabTax = 60000 + (generalIncome - 1200000) * 0.15;
  } else if (generalIncome <= 2000000) {
    slabTax = 120000 + (generalIncome - 1600000) * 0.20;
  } else if (generalIncome <= 2400000) {
    slabTax = 200000 + (generalIncome - 2000000) * 0.25;
  } else {
    slabTax = 300000 + (generalIncome - 2400000) * 0.30;
  }
  
  // 2. Capital Gains Tax
  const stcgTax = stcg * 0.20;
  
  const ltcgExemptAmount = 125000;
  const taxableLtcg = Math.max(0, ltcg - ltcgExemptAmount);
  const ltcgTax = taxableLtcg * 0.125;
  
  const otherGainsTax = input.capitalGains.otherGains * 0.20;
  const totalSpecialTax = stcgTax + ltcgTax + otherGainsTax;
  
  let preCessTax = slabTax + totalSpecialTax;
  
  // 3. Rebate u/s 87A (New Regime: Taxable income up to 12L gets 100% rebate up to 60k)
  let rebate87A = 0;
  if (totalTaxableIncome <= 1200000) {
    // Note: Rebate does not apply to LTCG u/s 112A.
    // So we subtract LTCG tax from rebate calculation.
    const maxRebateAllowed = 60000;
    rebate87A = Math.min(slabTax + stcgTax, maxRebateAllowed);
  }
  
  // Marginal Relief for New Regime Section 87A:
  // If income slightly exceeds 12L, the tax should not exceed the income exceeding 12L.
  let marginalRelief = 0;
  if (totalTaxableIncome > 1200000 && totalTaxableIncome <= 1275000) {
    const taxOn12LAndUnder = Math.max(0, preCessTax - rebate87A);
    const excessIncome = totalTaxableIncome - 1200000;
    if (preCessTax > excessIncome) {
      marginalRelief = preCessTax - excessIncome;
      preCessTax = excessIncome;
    }
  } else {
    preCessTax = Math.max(0, preCessTax - rebate87A);
  }
  
  // 4. Surcharge (Simplified for normal income thresholds: >50L = 10%, >1C = 15%, etc. capped at 25% for New Regime)
  let surcharge = 0;
  if (totalTaxableIncome > 5000000 && totalTaxableIncome <= 10000000) {
    surcharge = preCessTax * 0.10;
  } else if (totalTaxableIncome > 10000000) {
    surcharge = preCessTax * 0.15;
  }
  
  // 5. Cess (4% of Tax + Surcharge)
  const cess = (preCessTax + surcharge) * 0.04;
  
  const totalTaxPayable = Math.round(preCessTax + surcharge + cess);
  
  return {
    regime: 'NEW',
    grossSalary,
    standardDeduction,
    exemptionsTotal,
    deductionsTotal,
    otherIncome: input.otherIncome,
    salaryIncomeChargeable,
    capitalGainsTotal,
    totalTaxableIncome,
    slabTax,
    stcgTax,
    ltcgTax,
    preCessTax,
    rebate87A,
    cess,
    surcharge,
    totalTaxPayable
  };
}

/**
 * Compares Old vs New Regimes and recommends the lower tax option
 */
export function compareRegimes(input: TaxInput): TaxComparison {
  const oldRegime = calculateOldRegime(input);
  const newRegime = calculateNewRegime(input);
  
  const recommendedRegime = oldRegime.totalTaxPayable <= newRegime.totalTaxPayable ? 'OLD' : 'NEW';
  const taxDifference = Math.abs(oldRegime.totalTaxPayable - newRegime.totalTaxPayable);
  
  return {
    oldRegime,
    newRegime,
    recommendedRegime,
    taxDifference
  };
}
