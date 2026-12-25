import Ionicons from '@expo/vector-icons/Ionicons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SavedAddress } from '../store/useShop';
import { choice } from '../lib/a11y';
import { C, themed } from '../theme';
import { Tag } from './bits';
import { t } from '../i18n';

const ICONS = { Home: 'home-outline', Work: 'briefcase-outline', Other: 'location-outline' } as const;

/** One saved address, as listed in the address book and the checkout picker. */
export function AddressCard({
  address: a,
  isDefault,
  onPress,
  left,
  right,
  checked,
}: {
  address: SavedAddress;
  isDefault: boolean;
  onPress: () => void;
  left?: ReactNode;
  right?: ReactNode;
  /** Set when the card is one option in a picker. */
  checked?: boolean;
}) {
  return (
    <Pressable {...(checked === undefined ? { accessibilityRole: 'button' as const } : choice('radio', checked))} onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
      {left}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.top} numberOfLines={1}>
          <Text style={{ fontWeight: '600' }}>{a.name}</Text> <Text style={{ color: C.muted }}>{a.phone}</Text>
        </Text>
        <Text style={styles.small}>{a.line1}</Text>
        <Text style={styles.small}>{a.city}</Text>
        <View style={styles.tags}>
          {isDefault && <Tag text={t('Default')} color={C.primaryText} border={C.primary} />}
          <View style={styles.label}>
            <Ionicons name={ICONS[a.label]} size={11} color={C.muted} />
            <Text style={styles.labelText}>{t(a.label)}</Text>
          </View>
        </View>
      </View>
      {right}
    </Pressable>
  );
}

const styles = themed(() => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.card,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.line,
  },
  top: { color: C.text, fontSize: 14 },
  small: { fontSize: 12, color: C.muted },
  tags: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  labelText: { fontSize: 11, color: C.muted },
}));
