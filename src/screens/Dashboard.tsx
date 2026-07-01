import React, { useState } from 'react';
import { View, StyleSheet, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { ParsedForm16, ParsedCapitalGains } from '../utils/parsers';
import { compareRegimes, TaxInput, TaxBreakdown } from '../utils/taxCalculator';
import { Card } from '../components/Card';
import { ComparisonChart } from '../components/ComparisonChart';
import { ParsedAisData } from '../../App';

interface DashboardProps {
  form16: ParsedForm16;
  capGains?: ParsedCapitalGains;
  ais?: ParsedAisData;
  onReset: () => void;
  onLockPremium: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ form16, capGains, ais, onReset, onLockPremium }) => {
  // Input states initialized from parsed data
  const [section80C, setSection80C] = useState('150000'); 
  const [section80D, setSection80D] = useState('25000');  
  const [hraExemption, setHraExemption] = useState('0');
  
  // Tax Input assembly
  const taxInput: TaxInput = {
    grossSalary: form16.totalSalary,
    exemptions: {
      hra: parseFloat(hraExemption) || 0,
      lta: 0,
      otherExemptions: 0,
    },
    deductions: {
      section80C: parseFloat(section80C) || 0,
      section80D: parseFloat(section80D) || 0,
      section80CCD1B: 0,
      section80CCD2: 0,
      otherDeductions: 0,
    },
    capitalGains: {
      stcgEquity: capGains?.stcg || 0,
      ltcgEquity: capGains?.ltcg || 0,
      otherGains: 0,
    },
    otherIncome: (ais?.dividendIncome || 0) + (ais?.interestIncome || 0),
  };

  const comparison = compareRegimes(taxInput);
  
  // Active selected regime tab
  const [activeRegime, setActiveRegime] = useState<'NEW' | 'OLD'>(comparison.recommendedRegime);

  const activeBreakdown = activeRegime === 'NEW' ? comparison.newRegime : comparison.oldRegime;
  const balance = activeBreakdown.totalTaxPayable - (form16.totalTdsDeducted || 0);

  const formatCurrency = (val: number) => {
    return '₹' + Math.round(val).toLocaleString('en-IN');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Tax Comparison</Text>
          <Text style={styles.headerSub}>Financial Year 2025-26 (AY 2026-27)</Text>
        </View>
        <TouchableOpacity style={styles.resetBtn} onPress={onReset}>
          <Text style={styles.resetBtnText}>Upload New</Text>
        </TouchableOpacity>
      </View>

      {/* Recommended Regime Banner */}
      <Card variant={comparison.recommendedRegime === 'NEW' ? 'success' : 'accent'}>
        <Text style={styles.bannerTitle}>RECOMMENDED DECISION</Text>
        <Text style={styles.bannerBigText}>Choose the {comparison.recommendedRegime === 'NEW' ? 'New Tax Regime' : 'Old Tax Regime'}</Text>
        <Text style={styles.bannerDesc}>
          By selecting the {comparison.recommendedRegime === 'NEW' ? 'New' : 'Old'} Regime, you save{' '}
          <Text style={styles.savingsHighlight}>{formatCurrency(comparison.taxDifference)}</Text> in tax liability.
        </Text>
      </Card>

      {/* Active Regime Selection Toggle */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeRegime === 'NEW' ? styles.activeTab : null]} 
          onPress={() => setActiveRegime('NEW')}
        >
          <Text style={[styles.tabText, activeRegime === 'NEW' ? styles.activeTabText : null]}>New Regime</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeRegime === 'OLD' ? styles.activeTab : null]} 
          onPress={() => setActiveRegime('OLD')}
        >
          <Text style={[styles.tabText, activeRegime === 'OLD' ? styles.activeTabText : null]}>Old Regime</Text>
        </TouchableOpacity>
      </View>

      {/* Highlighted Balance Card (Refund/Due Status) */}
      <Card 
        variant={balance < 0 ? 'success' : balance > 0 ? 'warning' : 'accent'}
        style={styles.balanceHighlightCard}
      >
        <Text style={styles.balanceTitle}>TAX STATUS ({activeRegime === 'NEW' ? 'NEW REGIME' : 'OLD REGIME'})</Text>
        <Text style={[
          styles.balanceAmount, 
          balance < 0 ? styles.greenText : balance > 0 ? styles.redText : styles.blueText
        ]}>
          {balance > 0 ? `Pay ${formatCurrency(balance)}` : balance < 0 ? `Refund ${formatCurrency(Math.abs(balance))}` : '₹0'}
        </Text>
        <Text style={styles.balanceDesc}>
          {balance > 0 
            ? 'You have an outstanding tax liability to pay.' 
            : balance < 0 
            ? 'You are eligible for a tax refund!' 
            : 'Your computed tax is fully paid by TDS.'}
        </Text>
      </Card>

      {/* Svg Chart */}
      <Card variant="glass" title="Visual Breakdown">
        <ComparisonChart 
          oldTax={comparison.oldRegime.totalTaxPayable} 
          newTax={comparison.newRegime.totalTaxPayable} 
        />
      </Card>

      {/* Interactive Adjustments for Old Regime */}
      <Card variant="glass" title="Deductions Planner (Old Regime)">
        <Text style={styles.inputDesc}>Adjust your eligible investments below to see if the Old Regime becomes more beneficial.</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Sec 80C (PPF, EPF, ELSS, LIC)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={section80C}
            onChangeText={setSection80C}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Sec 80D (Health Insurance Premium)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={section80D}
            onChangeText={setSection80D}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>HRA (House Rent Allowance Exemption)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={hraExemption}
            onChangeText={setHraExemption}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </Card>

      {/* Detailed Side-by-Side Table */}
      <Card variant="solid" title="Detailed Tax Breakdown">
        {/* Row Header */}
        <View style={[styles.tableRow, styles.tableHeader]}>
          <Text style={[styles.col, styles.colLabel, styles.headerText]}>Income / Deduction Heads</Text>
          <Text style={[styles.col, styles.colVal, styles.headerText]}>Old Regime</Text>
          <Text style={[styles.col, styles.colVal, styles.headerText]}>New Regime</Text>
        </View>

        {/* Gross Salary */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Gross Salary</Text>
          <Text style={[styles.col, styles.colVal]}>{formatCurrency(taxInput.grossSalary)}</Text>
          <Text style={[styles.col, styles.colVal]}>{formatCurrency(taxInput.grossSalary)}</Text>
        </View>

        {/* Standard Deduction */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Standard Deduction (u/s 16)</Text>
          <Text style={[styles.col, styles.colVal, styles.redText]}>- {formatCurrency(comparison.oldRegime.standardDeduction)}</Text>
          <Text style={[styles.col, styles.colVal, styles.greenText]}>- {formatCurrency(comparison.newRegime.standardDeduction)}</Text>
        </View>

        {/* Exemptions */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Exemptions (HRA, etc.)</Text>
          <Text style={[styles.col, styles.colVal, styles.redText]}>- {formatCurrency(comparison.oldRegime.exemptionsTotal)}</Text>
          <Text style={[styles.col, styles.colVal]}>Exempt u/s 115BAC</Text>
        </View>

        {/* Chapter VI-A Deductions */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Chapter VI-A (80C, 80D, etc.)</Text>
          <Text style={[styles.col, styles.colVal, styles.redText]}>- {formatCurrency(comparison.oldRegime.deductionsTotal)}</Text>
          <Text style={[styles.col, styles.colVal]}>Not Allowed</Text>
        </View>

        {/* Capital Gains (STCG + LTCG) */}
        {taxInput.capitalGains.stcgEquity + taxInput.capitalGains.ltcgEquity > 0 && (
          <View style={styles.tableRow}>
            <Text style={[styles.col, styles.colLabel]}>Net Share Capital Gains</Text>
            <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.oldRegime.capitalGainsTotal)}</Text>
            <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.newRegime.capitalGainsTotal)}</Text>
          </View>
        )}

        {/* AIS Income */}
        {taxInput.otherIncome > 0 && (
          <View style={styles.tableRow}>
            <Text style={[styles.col, styles.colLabel]}>Other Income (AIS)</Text>
            <Text style={[styles.col, styles.colVal]}>{formatCurrency(taxInput.otherIncome)}</Text>
            <Text style={[styles.col, styles.colVal]}>{formatCurrency(taxInput.otherIncome)}</Text>
          </View>
        )}

        {/* Net Taxable Income */}
        <View style={[styles.tableRow, styles.subtotalRow]}>
          <Text style={[styles.col, styles.colLabel, styles.boldText]}>Net Taxable Income</Text>
          <Text style={[styles.col, styles.colVal, styles.boldText]}>{formatCurrency(comparison.oldRegime.totalTaxableIncome)}</Text>
          <Text style={[styles.col, styles.colVal, styles.boldText]}>{formatCurrency(comparison.newRegime.totalTaxableIncome)}</Text>
        </View>

        {/* Tax on Slab Rates */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Slab Rate Tax</Text>
          <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.oldRegime.slabTax)}</Text>
          <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.newRegime.slabTax)}</Text>
        </View>

        {/* Capital Gains Tax */}
        {(comparison.oldRegime.stcgTax > 0 || comparison.oldRegime.ltcgTax > 0) && (
          <View style={styles.tableRow}>
            <Text style={[styles.col, styles.colLabel]}>Capital Gains Tax</Text>
            <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.oldRegime.stcgTax + comparison.oldRegime.ltcgTax)}</Text>
            <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.newRegime.stcgTax + comparison.newRegime.ltcgTax)}</Text>
          </View>
        )}

        {/* Rebate 87A */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Rebate (u/s 87A)</Text>
          <Text style={[styles.col, styles.colVal, styles.greenText]}>- {formatCurrency(comparison.oldRegime.rebate87A)}</Text>
          <Text style={[styles.col, styles.colVal, styles.greenText]}>- {formatCurrency(comparison.newRegime.rebate87A)}</Text>
        </View>

        {/* Cess */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>Health & Education Cess (4%)</Text>
          <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.oldRegime.cess)}</Text>
          <Text style={[styles.col, styles.colVal]}>{formatCurrency(comparison.newRegime.cess)}</Text>
        </View>

        {/* Total Tax Computed */}
        <View style={[styles.tableRow, styles.totalRow]}>
          <Text style={[styles.col, styles.colLabel, styles.boldText, { color: '#ffffff' }]}>Total Tax Computed</Text>
          <Text style={[styles.col, styles.colVal, styles.boldText, { color: '#f43f5e' }]}>{formatCurrency(comparison.oldRegime.totalTaxPayable)}</Text>
          <Text style={[styles.col, styles.colVal, styles.boldText, { color: '#10b981' }]}>{formatCurrency(comparison.newRegime.totalTaxPayable)}</Text>
        </View>
        
        {/* TDS Deducted */}
        <View style={styles.tableRow}>
          <Text style={[styles.col, styles.colLabel]}>TDS Deducted (Form 16)</Text>
          <Text style={[styles.col, styles.colVal]}>- {formatCurrency(form16.totalTdsDeducted || 0)}</Text>
          <Text style={[styles.col, styles.colVal]}>- {formatCurrency(form16.totalTdsDeducted || 0)}</Text>
        </View>

        {/* Balance Tax Payable / Refund */}
        <View style={[styles.tableRow, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
          <Text style={[styles.col, styles.colLabel, styles.boldText, { color: '#ffffff' }]}>Extra Tax Due / (Refund)</Text>
          <Text style={[styles.col, styles.colVal, styles.boldText, { color: '#fbbf24' }]}>
            {comparison.oldRegime.totalTaxPayable - (form16.totalTdsDeducted || 0) > 0 
              ? `Pay ${formatCurrency(comparison.oldRegime.totalTaxPayable - (form16.totalTdsDeducted || 0))}` 
              : `Refund ${formatCurrency(Math.abs(comparison.oldRegime.totalTaxPayable - (form16.totalTdsDeducted || 0)))}`}
          </Text>
          <Text style={[styles.col, styles.colVal, styles.boldText, { color: '#fbbf24' }]}>
            {comparison.newRegime.totalTaxPayable - (form16.totalTdsDeducted || 0) > 0 
              ? `Pay ${formatCurrency(comparison.newRegime.totalTaxPayable - (form16.totalTdsDeducted || 0))}` 
              : `Refund ${formatCurrency(Math.abs(comparison.newRegime.totalTaxPayable - (form16.totalTdsDeducted || 0)))}`}
          </Text>
        </View>
      </Card>

      {/* CTA to view detailed forms & unlock pre-filled JSON generation */}
      <TouchableOpacity style={styles.premiumButton} onPress={onLockPremium}>
        <Text style={styles.premiumText}>✨ Unlock Pre-Filled ITR JSON & Forms</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#0d0e12',
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  },
  headerSub: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  resetBtn: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  resetBtnText: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '600',
  },
  bannerTitle: {
    color: '#34d399',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  bannerBigText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  bannerDesc: {
    color: '#cbd5e1',
    fontSize: 13,
    lineHeight: 18,
  },
  savingsHighlight: {
    color: '#10b981',
    fontWeight: '800',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 4,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#6366f1',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#ffffff',
  },
  balanceHighlightCard: {
    alignItems: 'center',
    paddingVertical: 20,
    borderWidth: 2,
  },
  balanceTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 6,
  },
  balanceDesc: {
    color: '#cbd5e1',
    fontSize: 13,
    textAlign: 'center',
  },
  inputDesc: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 16,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    color: '#cbd5e1',
    fontSize: 13,
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  tableHeader: {
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255, 255, 255, 0.15)',
    paddingBottom: 8,
  },
  headerText: {
    color: '#94a3b8',
    fontWeight: '700',
    fontSize: 12,
  },
  col: {
    color: '#e2e8f0',
    fontSize: 13,
  },
  colLabel: {
    flex: 2,
  },
  colVal: {
    flex: 1.2,
    textAlign: 'right',
  },
  subtotalRow: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    paddingHorizontal: 4,
  },
  totalRow: {
    borderBottomWidth: 0,
    paddingTop: 16,
    paddingBottom: 4,
    borderTopWidth: 2,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  boldText: {
    fontWeight: '800',
    fontSize: 14,
  },
  redText: {
    color: '#f43f5e',
  },
  greenText: {
    color: '#10b981',
  },
  blueText: {
    color: '#6366f1',
  },
  premiumButton: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginVertical: 28,
  },
  premiumText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
