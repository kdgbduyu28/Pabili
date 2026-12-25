import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/bits';
import { Header, Wrap, back } from '../../components/Page';
import { success, tap, warn } from '../../lib/haptics';
import { Address, AddressLabel, DEFAULT_ADDRESS, SavedAddress, addressBook, defaultAddress, useShop } from '../../store/useShop';
import { toast } from '../../store/useUi';
import { choice } from '../../lib/a11y';
import { C, R, themed } from '../../theme';
import { t } from '../../i18n';

const FIELDS: { key: keyof Address; label: string; placeholder: string }[] = [
  { key: 'name', label: 'Full Name', placeholder: 'Juan Dela Cruz' },
  { key: 'phone', label: 'Phone Number', placeholder: '(+63) 917 000 0000' },
  { key: 'line1', label: 'Street, Building, Barangay', placeholder: '123 Wishlist St.' },
  { key: 'city', label: 'City, Province', placeholder: 'Quezon City, Metro Manila' },
];

const LABELS: AddressLabel[] = ['Home', 'Work', 'Other'];

/** Add a new address (no id) or edit a saved one. */
export default function EditAddress() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Read once: the form keeps its own copy while you type.
  const [{ existing, isDefault }] = useState(() => {
    const s = useShop.getState();
    const found = id ? addressBook(s).find((a) => a.id === id) : undefined;
    return { existing: found, isDefault: !!found && defaultAddress(s).id === found.id };
  });
  const [form, setForm] = useState<SavedAddress>(
    () => existing ?? { id: `a${Date.now().toString(36)}`, label: 'Home', name: '', phone: '', line1: '', city: '' },
  );
  const [makeDefault, setMakeDefault] = useState(isDefault);

  const save = () => {
    const clean = { ...form };
    for (const f of FIELDS) clean[f.key] = form[f.key].trim() || DEFAULT_ADDRESS[f.key];
    useShop.getState().saveAddress(clean, makeDefault);
    success();
    toast('Address saved');
    back();
  };

  const remove = () => {
    if (!existing || isDefault) return;
    warn();
    useShop.getState().removeAddress(existing.id);
    toast('Address deleted', 'trash-outline');
    back();
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title={existing ? t('Edit Address') : t('New Address')} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <Wrap style={{ maxWidth: 640, padding: 12, gap: 12 }}>
          <Text style={styles.note}>
            {t('This is only used to make the checkout feel real. It stays on this device and nothing is ever shipped.')}{' '}
            {t('Make one up if you like!')}
          </Text>
          {FIELDS.map((f) => (
            <View key={f.key} style={styles.field}>
              <Text style={styles.label}>{t(f.label)}</Text>
              <TextInput
                value={form[f.key]}
                onChangeText={(v) => setForm((x) => ({ ...x, [f.key]: v }))}
                accessibilityLabel={t(f.label)}
                // Keep the browser from filling in a real address.
                autoComplete="off"
                placeholder={t(f.placeholder)}
                placeholderTextColor={C.faint}
                style={styles.input}
              />
            </View>
          ))}
          <View style={styles.field}>
            <Text style={styles.label}>{t('Label as')}</Text>
            <View style={styles.labels}>
              {LABELS.map((l) => {
                const on = form.label === l;
                return (
                  <Pressable
                    key={l}
                    onPress={() => {
                      tap();
                      setForm((x) => ({ ...x, label: l }));
                    }}
                    style={[styles.chip, on && styles.chipOn]}
                    {...choice('radio', on)}
                  >
                    <Text style={[styles.chipText, on && { color: C.primaryText, fontWeight: '700' }]}>{t(l)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={[styles.field, styles.switchRow]}>
            <Text style={{ flex: 1, color: C.text, fontSize: 14 }}>{t('Set as default address')}</Text>
            <Switch
              accessibilityLabel={t('Set as default address')}
              value={makeDefault}
              disabled={isDefault}
              onValueChange={setMakeDefault}
            />
          </View>
          <Button title={t('Save')} onPress={save} />
          {existing && !isDefault && <Button title={t('Delete Address')} variant="outline" onPress={remove} />}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  note: { fontSize: 12, color: C.muted, lineHeight: 18 },
  field: { backgroundColor: C.card, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 8 },
  label: { fontSize: 11, color: C.muted },
  input: { fontSize: 15, color: C.text, paddingVertical: 6 },
  labels: { flexDirection: 'row', gap: 8, paddingVertical: 8 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: R.sm, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: C.surface },
  chipOn: { borderColor: C.primary, backgroundColor: C.primarySoft },
  chipText: { fontSize: 13, color: C.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
}));
