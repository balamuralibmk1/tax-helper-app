import 'dart:convert';

class JsonGenerator {
  static String generateItrJson({
    required String itrType,
    required String assessmentYear,
    required String fullName,
    required String employeePan,
    required double grossSalary,
    required double standardDeduction,
    required double totalExemptions,
    required double totalDeductions,
    required double interestIncome,
    required double dividendIncome,
    required double stcg,
    required double ltcg,
    required double computedTax,
    required double tdsCredit,
    required double balancePayable,
    required String employerName,
    required String employerTan,
  }) {
    final Map<String, dynamic> payload = {
      'itrType': itrType,
      'assessmentYear': assessmentYear,
      'personalInfo': {
        'fullName': fullName,
        'pan': employeePan,
        'filingSection': '139(1)', // On or before due date
        'taxpayerType': 'Individual',
      },
      'incomeDetails': {
        'salaryIncome': {
          'grossSalary': grossSalary,
          'deductionsUnderSec16': standardDeduction,
          'allowancesExemptUnderSec10': totalExemptions,
          'netSalaryChargeable': grossSalary - standardDeduction - totalExemptions,
        },
        'incomeFromOtherSources': {
          'interestIncome': interestIncome,
          'dividendIncome': dividendIncome,
          'totalOtherSources': interestIncome + dividendIncome,
        },
        'capitalGains': {
          'stcgTaxable20Percent': stcg,
          'ltcgTaxable12_5Percent': ltcg,
        },
      },
      'deductionsSchedule': {
        'chapterViaDeductions': totalDeductions,
      },
      'taxComputationDetails': {
        'grossTotalIncome': (grossSalary - standardDeduction - totalExemptions) + interestIncome + dividendIncome + stcg + ltcg,
        'totalTaxableIncome': ((grossSalary - standardDeduction - totalExemptions) + interestIncome + dividendIncome + stcg + ltcg) - totalDeductions,
        'taxPayableOnTotal': computedTax,
        'tdsClaimed': tdsCredit,
        'netTaxRefundOrPayable': balancePayable,
      },
      'tdsSchedules': [
        {
          'deductorTan': employerTan,
          'deductorName': employerName,
          'incomeUnderHeadSalaries': grossSalary,
          'totalTdsClaimed': tdsCredit,
        }
      ],
      'systemMetadata': {
        'utilityVersion': 'AY 2026-27 v1.0.0',
        'generatedTimestamp': DateTime.now().toIso8601String(),
        'clientApp': 'TaxMate AI (Offline)',
      }
    };

    return const JsonEncoder.withIndent('  ').convert(payload);
  }
}
