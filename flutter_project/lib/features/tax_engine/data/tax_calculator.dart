import 'dart:math';

class TaxInput {
  final double grossSalary;
  final double otherIncome; // e.g. Interest, Dividends
  final Exemptions exemptions;
  final Deductions deductions;
  final CapitalGains capitalGains;

  TaxInput({
    required this.grossSalary,
    required this.otherIncome,
    required this.exemptions,
    required this.deductions,
    required this.capitalGains,
  });
}

class Exemptions {
  final double hra;
  final double lta;
  final double otherExemptions;

  Exemptions({
    required this.hra,
    required this.lta,
    required this.otherExemptions,
  });

  double get total => hra + lta + otherExemptions;
}

class Deductions {
  final double section80C;
  final double section80D;
  final double section80CCD1B;
  final double section80CCD2;
  final double otherDeductions;

  Deductions({
    required this.section80C,
    required this.section80D,
    required this.section80CCD1B,
    required this.section80CCD2,
    required this.otherDeductions,
  });

  double get oldRegimeTotal {
    // 80C cap is 1.5L
    final allowed80C = min(section80C, 150000.0);
    // 80CCD(1B) cap is 50k
    final allowed80CCD1B = min(section80CCD1B, 50000.0);
    return allowed80C + section80D + allowed80CCD1B + section80CCD2 + otherDeductions;
  }
}

class CapitalGains {
  final double stcgEquity; // Taxed at 20%
  final double ltcgEquity; // Taxed at 12.5% (over 1.25L exemption)
  final double otherGains;

  CapitalGains({
    required this.stcgEquity,
    required this.ltcgEquity,
    required this.otherGains,
  });

  double get total => stcgEquity + ltcgEquity + otherGains;
}

class TaxBreakdown {
  final double standardDeduction;
  final double exemptionsTotal;
  final double deductionsTotal;
  final double otherIncome;
  final double capitalGainsTotal;
  final double totalTaxableIncome;
  final double slabTax;
  final double stcgTax;
  final double ltcgTax;
  final double rebate87A;
  final double cess;
  final double totalTaxPayable;

  TaxBreakdown({
    required this.standardDeduction,
    required this.exemptionsTotal,
    required this.deductionsTotal,
    required this.otherIncome,
    required this.capitalGainsTotal,
    required this.totalTaxableIncome,
    required this.slabTax,
    required this.stcgTax,
    required this.ltcgTax,
    required this.rebate87A,
    required this.cess,
    required this.totalTaxPayable,
  });
}

class ComparisonResult {
  final TaxBreakdown oldRegime;
  final TaxBreakdown newRegime;
  final String recommendedRegime;
  final double taxDifference;

  ComparisonResult({
    required this.oldRegime,
    required this.newRegime,
    required this.recommendedRegime,
    required this.taxDifference,
  });
}

class TaxCalculator {
  // Slabs rules configurations can be loaded from local json files
  static TaxBreakdown calculateOldRegime(TaxInput input) {
    const stdDed = 50000.0;
    final salaryComponent = max(0.0, input.grossSalary - stdDed - input.exemptions.total);
    final deductions = input.deductions.oldRegimeTotal;
    
    final generalTaxableIncome = max(0.0, salaryComponent + input.otherIncome - deductions);
    
    // Slab computation for Old Regime (AY 2026-27 / FY 2025-26)
    double slabTax = 0.0;
    if (generalTaxableIncome <= 250000) {
      slabTax = 0;
    } else if (generalTaxableIncome <= 500000) {
      slabTax = (generalTaxableIncome - 250000) * 0.05;
    } else if (generalTaxableIncome <= 1000000) {
      slabTax = 12500 + (generalTaxableIncome - 500000) * 0.20;
    } else {
      slabTax = 112500 + (generalTaxableIncome - 1000000) * 0.30;
    }

    // Capital gains taxes (Equity: STCG @ 20%, LTCG @ 12.5% with 1.25L free slab)
    final stcgTax = input.capitalGains.stcgEquity * 0.20;
    final ltcgTaxable = max(0.0, input.capitalGains.ltcgEquity - 125000.0);
    final ltcgTax = ltcgTaxable * 0.125;

    double preCessTax = slabTax + stcgTax + ltcgTax;
    final totalTaxableIncome = generalTaxableIncome + input.capitalGains.total;

    // Rebate 87A for Old regime (Applicable if taxable income is <= 5L)
    double rebate = 0.0;
    if (totalTaxableIncome <= 500000.0) {
      rebate = min(preCessTax, 12500.0);
    }

    preCessTax = max(0.0, preCessTax - rebate);
    final cess = preCessTax * 0.04;

    return TaxBreakdown(
      standardDeduction: stdDed,
      exemptionsTotal: input.exemptions.total,
      deductionsTotal: deductions,
      otherIncome: input.otherIncome,
      capitalGainsTotal: input.capitalGains.total,
      totalTaxableIncome: totalTaxableIncome,
      slabTax: slabTax,
      stcgTax: stcgTax,
      ltcgTax: ltcgTax,
      rebate87A: rebate,
      cess: cess,
      totalTaxPayable: preCessTax + cess,
    );
  }

  static TaxBreakdown calculateNewRegime(TaxInput input) {
    // Under New Regime: Standard deduction is 75,000 for salaried employees.
    const stdDed = 75000.0;
    final taxableSalary = max(0.0, input.grossSalary - stdDed);
    final generalTaxableIncome = taxableSalary + input.otherIncome;

    // Slabs computation for New Regime (FY 2025-26 rules u/s 115BAC):
    // 0 - 4,00,000 : Nil
    // 4,00,001 - 8,00,000 : 5%
    // 8,00,001 - 12,00,000 : 10%
    // 12,00,001 - 16,00,000 : 15%
    // 16,00,001 - 20,00,000 : 20%
    // 20,00,001 - 24,00,000 : 25%
    // Above 24,00,000 : 30%
    double slabTax = 0.0;
    if (generalTaxableIncome <= 400000) {
      slabTax = 0;
    } else if (generalTaxableIncome <= 800000) {
      slabTax = (generalTaxableIncome - 400000) * 0.05;
    } else if (generalTaxableIncome <= 1200000) {
      slabTax = 20000 + (generalTaxableIncome - 800000) * 0.10;
    } else if (generalTaxableIncome <= 1600000) {
      slabTax = 60000 + (generalTaxableIncome - 1200000) * 0.15;
    } else if (generalTaxableIncome <= 2000000) {
      slabTax = 120000 + (generalTaxableIncome - 1600000) * 0.20;
    } else if (generalTaxableIncome <= 2400000) {
      slabTax = 200000 + (generalTaxableIncome - 2000000) * 0.25;
    } else {
      slabTax = 300000 + (generalTaxableIncome - 2400000) * 0.30;
    }

    final stcgTax = input.capitalGains.stcgEquity * 0.20;
    final ltcgTaxable = max(0.0, input.capitalGains.ltcgEquity - 125000.0);
    final ltcgTax = ltcgTaxable * 0.125;

    double preCessTax = slabTax + stcgTax + ltcgTax;
    final totalTaxableIncome = generalTaxableIncome + input.capitalGains.total;

    // Rebate 87A for New Regime (Taxable income <= 12L get full rebate up to 60k)
    double rebate = 0.0;
    if (totalTaxableIncome <= 1200000.0) {
      rebate = min(preCessTax, 60000.0);
    }

    // Marginal relief for income slightly over 12L (e.g. up to 12.75L)
    if (totalTaxableIncome > 1200000.0 && totalTaxableIncome <= 1275000.0) {
      final excessIncome = totalTaxableIncome - 1200000.0;
      if (preCessTax > excessIncome) {
        preCessTax = excessIncome; // Tax capped at excess income amount
      }
    } else {
      preCessTax = max(0.0, preCessTax - rebate);
    }

    final cess = preCessTax * 0.04;

    return TaxBreakdown(
      standardDeduction: stdDed,
      exemptionsTotal: 0.0, // Deductions/exemptions are not allowed under New Regime
      deductionsTotal: 0.0,
      otherIncome: input.otherIncome,
      capitalGainsTotal: input.capitalGains.total,
      totalTaxableIncome: totalTaxableIncome,
      slabTax: slabTax,
      stcgTax: stcgTax,
      ltcgTax: ltcgTax,
      rebate87A: rebate,
      cess: cess,
      totalTaxPayable: preCessTax + cess,
    );
  }

  static ComparisonResult compare(TaxInput input) {
    final oldBreakdown = calculateOldRegime(input);
    final newBreakdown = calculateNewRegime(input);
    final diff = (oldBreakdown.totalTaxPayable - newBreakdown.totalTaxPayable).abs();
    final rec = oldBreakdown.totalTaxPayable <= newBreakdown.totalTaxPayable ? 'OLD' : 'NEW';

    return ComparisonResult(
      oldRegime: oldBreakdown,
      newRegime: newBreakdown,
      recommendedRegime: rec,
      taxDifference: diff,
    );
  }
}
