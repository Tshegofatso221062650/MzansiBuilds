import { StyleSheet } from 'react-native';

import { Colors } from './colors';

export const commonStyles = StyleSheet.create({
  // Header styles
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.secondary,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // Input styles
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: Colors.text,
  },
  inputMultiline: {
    minHeight: 120,
  },

  // Button styles
  buttonPrimary: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 16,
  },
  buttonPrimaryText: {
    color: Colors.text,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 16,
  },
  buttonSecondary: {
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 16,
    borderRadius: 16,
  },
  buttonSecondaryText: {
    color: Colors.text,
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 16,
  },
  buttonDestructive: {
    backgroundColor: Colors.error,
    padding: 16,
    borderRadius: 16,
  },
  buttonDestructiveText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '700',
    fontSize: 16,
  },

  // Card/Section styles
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: 12,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.secondary,
    marginBottom: 12,
  },

  // Text styles
  textPrimary: {
    color: Colors.text,
  },
  textSecondary: {
    color: Colors.textSecondary,
  },
  textTertiary: {
    color: Colors.textTertiary,
  },
  textError: {
    color: Colors.error,
  },

  // Filter chip styles
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    marginRight: 8,
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipInactive: {
    backgroundColor: Colors.inputBackground,
    borderColor: Colors.surfaceBorder,
  },
  filterChipTextActive: {
    color: '#000',
    fontWeight: '700',
    fontSize: 13,
  },
  filterChipTextInactive: {
    color: Colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
});
