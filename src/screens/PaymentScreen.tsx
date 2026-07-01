import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Card } from '../components/Card';

interface PaymentScreenProps {
  onBack: () => void;
  onPaymentSuccess: () => void;
}

export const PaymentScreen: React.FC<PaymentScreenProps> = ({ onBack, onPaymentSuccess }) => {
  const [processing, setProcessing] = useState(false);

  const handlePurchase = () => {
    setProcessing(true);
    // Simulate Google Play Billing integration
    setTimeout(() => {
      setProcessing(false);
      Alert.alert(
        'Purchase Success',
        'Thank you! Your payment was verified via Google Play Billing. Pre-filled ITR XML/JSON generation is now unlocked!',
        [
          { text: 'OK', onPress: onPaymentSuccess }
        ]
      );
    }, 2000);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Unlock Premium Features</Text>
      <Text style={styles.subtitle}>Get your pre-filled ITR forms & help support an ad-free tax tool.</Text>

      <Card variant="accent" title="PRO LICENSE">
        <Text style={styles.price}>₹499 <Text style={styles.period}>/ one-time</Text></Text>
        
        <View style={styles.featureItem}>
          <Text style={styles.featureCheck}>✓</Text>
          <Text style={styles.featureText}>Generate Pre-filled ITR-1 / ITR-2 JSON</Text>
        </View>
        <View style={styles.featureItem}>
          <Text style={styles.featureCheck}>✓</Text>
          <Text style={styles.featureText}>Detailed capital gains sheet export</Text>
        </View>
        <View style={styles.featureItem}>
          <Text style={styles.featureCheck}>✓</Text>
          <Text style={styles.featureText}>Offline local parsing (Form 16 & AIS)</Text>
        </View>
        <View style={styles.featureItem}>
          <Text style={styles.featureCheck}>✓</Text>
          <Text style={styles.featureText}>100% Ad-Free Experience forever</Text>
        </View>

        <TouchableOpacity style={styles.payButton} onPress={handlePurchase} disabled={processing}>
          {processing ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.payButtonText}>🚀 Pay with Google Play</Text>
          )}
        </TouchableOpacity>
        
        <Text style={styles.disclaimer}>Secured by Google Play Billing. Refundable within 48 hours.</Text>
      </Card>
      
      <View style={styles.infoBox}>
        <Text style={styles.infoText}>💡 Your payment directly supports this project. We do not show ads and we do not sell your personal financial data to credit card or loan agencies.</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 24,
    backgroundColor: '#0d0e12',
    flex: 1,
    justifyContent: 'center',
  },
  backBtn: {
    marginBottom: 28,
  },
  backBtnText: {
    color: '#6366f1',
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 14,
    marginBottom: 24,
    lineHeight: 20,
  },
  price: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 20,
  },
  period: {
    fontSize: 14,
    color: '#94a3b8',
    fontWeight: '400',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureCheck: {
    color: '#10b981',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 10,
  },
  featureText: {
    color: '#cbd5e1',
    fontSize: 14,
  },
  payButton: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 10,
  },
  payButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  disclaimer: {
    color: '#64748b',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 6,
  },
  infoBox: {
    marginTop: 24,
    padding: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  infoText: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
