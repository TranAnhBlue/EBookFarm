import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

export default function AppState({
  type = 'loading',
  message,
  actionLabel,
  onAction,
}) {
  const isLoading = type === 'loading';

  return (
    <View style={styles.container}>
      {isLoading ? (
        <ActivityIndicator size="large" color="#22c55e" />
      ) : (
        <Feather name={type === 'error' ? 'alert-circle' : 'inbox'} size={56} color="#94a3b8" />
      )}
      {message && <Text style={styles.message}>{message}</Text>}
      {onAction && actionLabel && (
        <TouchableOpacity style={styles.action} onPress={onAction}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  message: {
    marginTop: 16,
    color: '#64748b',
    fontSize: 16,
    textAlign: 'center',
  },
  action: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#16a34a',
  },
  actionText: {
    color: '#fff',
    fontWeight: '700',
  },
});
