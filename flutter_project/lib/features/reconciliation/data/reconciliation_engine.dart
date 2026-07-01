class ReconFinding {
  final String category;
  final double form16Value;
  final double aisValue;
  final double difference;
  final String severity; // 'info' | 'warning' | 'error'
  final String message;
  final String suggestedAction;

  ReconFinding({
    required this.category,
    required this.form16Value,
    required this.aisValue,
    required this.difference,
    required this.severity,
    required this.message,
    required this.suggestedAction,
  });

  Map<String, dynamic> toJson() => {
    'category': category,
    'form16Value': form16Value,
    'aisValue': aisValue,
    'difference': difference,
    'severity': severity,
    'message': message,
    'suggestedAction': suggestedAction,
  };
}

class ReconciliationEngine {
  static List<ReconFinding> reconcile({
    required double form16Salary,
    required double form16Tds,
    required double aisSalary,
    required double aisTds,
    required double aisInterest,
    required double aisDividend,
    required double brokerStcg,
    required double brokerLtcg,
    required double aisStcg,
    required double aisLtcg,
  }) {
    final List<ReconFinding> findings = [];

    // 1. Gross Salary Reconciliation
    if (form16Salary != aisSalary) {
      final diff = (aisSalary - form16Salary);
      final isUnderreported = diff > 0;
      findings.push(ReconFinding(
        category: 'Gross Salary',
        form16Value: form16Salary,
        aisValue: aisSalary,
        difference: diff,
        severity: isUnderreported ? 'error' : 'info',
        message: isUnderreported 
            ? 'AIS reports higher salary than Form 16. You might have missed salary from a previous employer.'
            : 'Form 16 reports higher salary than AIS. Ensure standard deductions were filed correctly.',
        suggestedAction: isUnderreported 
            ? 'Add the missing salary records and file combining Form 12B/16 from all employers.' 
            : 'File using the higher Form 16 salary, or coordinate with the HR department.',
      ));
    }

    // 2. TDS Reconciliation
    if (form16Tds != aisTds) {
      final diff = (form16Tds - aisTds).abs();
      if (diff > 10.0) { // Tolerate minor rounding differences
        findings.push(ReconFinding(
          category: 'TDS Deducted',
          form16Value: form16Tds,
          aisValue: aisTds,
          difference: diff,
          severity: 'warning',
          message: 'TDS reported in Form 16 does not match the TDS details parsed from AIS / Form 26AS.',
          suggestedAction: 'Verify that the employer has deposited TDS and filled quarterly Form 24Q returns correctly.',
        ));
      }
    }

    // 3. Interest Income from Bank (Normally absent on standard Form 16 unless declared)
    if (aisInterest > 0) {
      findings.push(ReconFinding(
        category: 'Interest Income',
        form16Value: 0.0,
        aisValue: aisInterest,
        difference: aisInterest,
        severity: aisInterest > 10000 ? 'warning' : 'info',
        message: 'Savings bank or Fixed Deposit interest of ₹${aisInterest.toStringAsFixed(0)} reported in AIS but missing in Form 16.',
        suggestedAction: 'This interest must be declared under "Income from Other Sources". Add to your ITR schedule.',
      ));
    }

    // 4. Dividend Income
    if (aisDividend > 0) {
      findings.push(ReconFinding(
        category: 'Dividend Income',
        form16Value: 0.0,
        aisValue: aisDividend,
        difference: aisDividend,
        severity: 'info',
        message: 'Dividends of ₹${aisDividend.toStringAsFixed(0)} are parsed from your AIS transactions.',
        suggestedAction: 'Declare dividends under "Income from Other Sources" sub-classified by quarters for advance tax reconciliation.',
      ));
    }

    // 5. Stock Capital Gains (Matches Broker statement parsed vs AIS reported trades)
    if ((brokerStcg + brokerLtcg) != (aisStcg + aisLtcg)) {
      final diff = ((brokerStcg + brokerLtcg) - (aisStcg + aisLtcg)).abs();
      if (diff > 100.0) {
        findings.push(ReconFinding(
          category: 'Share Capital Gains',
          form16Value: brokerStcg + brokerLtcg,
          aisValue: aisStcg + aisLtcg,
          difference: diff,
          severity: 'warning',
          message: 'Gains parsed from Broker Excel differ from transaction tallies reported in the AIS records.',
          suggestedAction: 'AIS values represent raw buy/sell transactions. Compute exact acquisition costs u/s 112A using your broker report.',
        ));
      }
    }

    return findings;
  }
}

extension _PushList<T> on List<T> {
  void push(T val) => add(val);
}
