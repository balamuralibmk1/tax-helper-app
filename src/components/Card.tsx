import React from 'react';
import { View, StyleSheet, ViewStyle, Text } from 'react-native';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'glass' | 'solid' | 'accent' | 'success' | 'warning';
  title?: string;
}

export const Card: React.FC<CardProps> = ({ children, style, variant = 'glass', title }) => {
  const getVariantStyle = () => {
    switch (variant) {
      case 'solid':
        return styles.solid;
      case 'accent':
        return styles.accent;
      case 'success':
        return styles.success;
      case 'warning':
        return styles.warning;
      case 'glass':
      default:
        return styles.glass;
    }
  };

  return (
    <View style={[styles.card, getVariantStyle(), style]}>
      {title && <Text style={styles.title}>{title}</Text>}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 18,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
  },
  glass: {
    backgroundColor: 'rgba(23, 27, 38, 0.75)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  solid: {
    backgroundColor: '#1b1f2e',
    borderColor: '#252b3e',
  },
  accent: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  success: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  warning: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  title: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
});
