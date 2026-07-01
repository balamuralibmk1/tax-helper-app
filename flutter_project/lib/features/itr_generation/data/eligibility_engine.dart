class EligibilityReport {
  final String eligibleItrType; // 'ITR-1' | 'ITR-2'
  final List<String> reasons;
  final List<String> warnings;
  final List<String> recommendations;

  EligibilityReport({
    required this.eligibleItrType,
    required this.reasons,
    required this.warnings,
    required this.recommendations,
  });

  Map<String, dynamic> toJson() => {
    'eligibleItrType': eligibleItrType,
    'reasons': reasons,
    'warnings': warnings,
    'recommendations': recommendations,
  };
}

class EligibilityEngine {
  static EligibilityReport checkEligibility({
    required double totalIncome,
    required bool hasCapitalGains,
    required bool hasMultipleProperties,
    required bool hasForeignAssets,
    required bool hasBusinessIncome,
    required double agriculturalIncome,
  }) {
    final List<String> reasons = [];
    final List<String> warnings = [];
    final List<String> recommendations = [];
    String itrType = 'ITR-1';

    // 1. Income limit rule (ITR-1 capped at 50 Lakhs)
    if (totalIncome > 5000000.0) {
      itrType = 'ITR-2';
      reasons.add('Total taxable income exceeds ₹50 Lakhs (₹${totalIncome.toStringAsFixed(0)}).');
    }

    // 2. Share market / Capital gains check
    if (hasCapitalGains) {
      itrType = 'ITR-2';
      reasons.add('Parsed stock or mutual fund transactions generated short-term or long-term Capital Gains.');
    }

    // 3. Property details check
    if (hasMultipleProperties) {
      itrType = 'ITR-2';
      reasons.add('Income reported from more than one house property.');
    }

    // 4. Foreign assets check (Filing ITR-2 is mandatory for foreign assets or foreign income)
    if (hasForeignAssets) {
      itrType = 'ITR-2';
      reasons.add('User possesses assets, bank accounts, or shares outside India.');
      warnings.add('Failure to disclose foreign holdings (Schedule FA) carries severe penalties under the Black Money Act.');
    }

    // 5. Business income checks
    if (hasBusinessIncome) {
      warnings.add('This app prepares ITR-1 & ITR-2. If you run a business or profession, you must prepare ITR-3 or ITR-4.');
    }

    // 6. Agricultural income cap
    if (agriculturalIncome > 5000.0) {
      itrType = 'ITR-2';
      reasons.add('Agricultural income exceeds the ITR-1 allowance of ₹5,000.');
    }

    // Default reasons for standard ITR-1
    if (itrType == 'ITR-1') {
      reasons.add('Salaried income with total revenue below ₹50 Lakhs.');
      reasons.add('No share capital gains or foreign assets declared.');
      recommendations.add('ITR-1 is highly simplified. Standard filing does not require extensive asset schedule details.');
    } else {
      recommendations.add('Filing ITR-2 requires adding Schedule CG (Capital Gains) and Schedule 112A for equity transactions.');
      recommendations.add('Verify that purchase details and buy prices are validated to avoid overpaying tax.');
    }

    return EligibilityReport(
      eligibleItrType: itrType,
      reasons: reasons,
      warnings: warnings,
      recommendations: recommendations,
    );
  }
}
