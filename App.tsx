import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, StatusBar } from 'react-native';
import { Form16Screen } from './src/screens/Form16Screen';
import { AisBrokerScreen } from './src/screens/AisBrokerScreen';
import { Dashboard } from './src/screens/Dashboard';
import { PaymentScreen } from './src/screens/PaymentScreen';
import { ParsedForm16, ParsedCapitalGains } from './src/utils/parsers';

export interface ParsedAisData {
  dividendIncome: number;
  interestIncome: number;
  otherIncome: number;
  salaryReported: number;
}

export default function App() {
  const [screen, setScreen] = useState<'form16' | 'ais_broker' | 'dashboard' | 'payment'>('form16');
  const [data, setData] = useState<{
    form16s?: ParsedForm16[];
    ais?: ParsedAisData;
    capGains?: ParsedCapitalGains;
  }>({});
  const [premiumUnlocked, setPremiumUnlocked] = useState(false);

  const handleForm16sParsed = (form16s: ParsedForm16[]) => {
    setData(prev => ({ ...prev, form16s }));
    setScreen('ais_broker');
  };

  const handleAisBrokerParsed = (ais?: ParsedAisData, capGains?: ParsedCapitalGains) => {
    setData(prev => ({ ...prev, ais, capGains }));
    setScreen('dashboard');
  };

  const handleReset = () => {
    setData({});
    setScreen('form16');
  };

  // Aggregated Form 16 representation for Dashboard calculations
  const aggregatedForm16: ParsedForm16 | undefined = data.form16s && data.form16s.length > 0 ? {
    hasPartA: true,
    hasPartB: true,
    partA: null,
    partB: null,
    employerName: data.form16s.length === 1 ? data.form16s[0].employerName : 'Multiple Employers',
    employerPan: data.form16s[0].employerPan,
    employeePan: data.form16s[0].employeePan,
    assessmentYear: data.form16s[0].assessmentYear,
    grossSalary: data.form16s.reduce((sum, f) => sum + f.grossSalary, 0),
    totalSalary: data.form16s.reduce((sum, f) => sum + f.totalSalary, 0),
    standardDeduction: 75000,
    netTaxPayable: data.form16s.reduce((sum, f) => sum + f.netTaxPayable, 0),
    totalTdsDeducted: data.form16s.reduce((sum, f) => sum + (f.totalTdsDeducted || 0), 0),
    optedNewRegime: true
  } : undefined;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0d0e12" />
      
      {screen === 'form16' && (
        <Form16Screen onNext={handleForm16sParsed} />
      )}
      
      {screen === 'ais_broker' && (
        <AisBrokerScreen 
          form16s={data.form16s || []} 
          onBack={() => setScreen('form16')}
          onNext={handleAisBrokerParsed} 
        />
      )}
      
      {screen === 'dashboard' && aggregatedForm16 && (
        <Dashboard
          form16={aggregatedForm16}
          capGains={data.capGains}
          ais={data.ais}
          onReset={handleReset}
          onLockPremium={() => setScreen('payment')}
        />
      )}
      
      {screen === 'payment' && (
        <PaymentScreen
          onBack={() => setScreen('dashboard')}
          onPaymentSuccess={() => {
            setPremiumUnlocked(true);
            setScreen('dashboard');
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0e12',
  },
});
