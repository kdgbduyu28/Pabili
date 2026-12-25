import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AddressCard } from '../../components/AddressCard';
import { Header, Wrap } from '../../components/Page';
import { addressBook, defaultAddress, useShop } from '../../store/useShop';
import { C, themed } from '../../theme';
import { t } from '../../i18n';

export default function Addresses() {
  // Select the raw fields: addressBook() builds a new array, which would loop a selector.
  const address = useShop((s) => s.address);
  const addresses = useShop((s) => s.addresses);
  const defaultAddressId = useShop((s) => s.defaultAddressId);
  const book = addressBook({ address, addresses, defaultAddressId });
  const def = defaultAddress({ address, addresses, defaultAddressId });

  return (
    <View style={{ flex: 1 }}>
      <Header title={t('My Addresses')} />
      <ScrollView>
        <Wrap style={{ maxWidth: 640 }}>
          <Text style={styles.section}>
            {t('This is only used to make the checkout feel real. It stays on this device and nothing is ever shipped.')}
          </Text>
          {book.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              isDefault={a.id === def.id}
              onPress={() => router.push(`/address/edit?id=${a.id}`)}
              right={<Text style={styles.edit}>{t('Edit')}</Text>}
            />
          ))}
          <Pressable accessibilityRole="button" style={styles.add} onPress={() => router.push('/address/edit')}>
            <Ionicons name="add-circle-outline" size={20} color={C.primaryText} />
            <Text style={styles.addText}>{t('Add a new address')}</Text>
          </Pressable>
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  section: { fontSize: 13, color: C.muted, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 8 },
  edit: { color: C.primaryText, fontSize: 13, fontWeight: '600' },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.card, padding: 16, marginTop: 8 },
  addText: { color: C.primaryText, fontSize: 14, fontWeight: '600' },
}));
