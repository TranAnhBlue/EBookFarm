import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';

export default function JournalTabBar({ tables, activeIndex, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      {tables.map((table, index) => (
        <TouchableOpacity
          key={table.tableName || index}
          style={[styles.tab, activeIndex === index && styles.activeTab]}
          onPress={() => onChange(index)}
        >
          <Text style={[styles.label, activeIndex === index && styles.activeLabel]}>
            {table.tableName}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    maxHeight: 58,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  content: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#f3f4f6',
  },
  activeTab: {
    backgroundColor: '#dcfce7',
  },
  label: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '600',
  },
  activeLabel: {
    color: '#15803d',
  },
});
