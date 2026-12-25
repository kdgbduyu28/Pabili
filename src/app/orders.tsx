import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, EmptyState, Price, ShopTag } from '../components/bits';
import { Header, Wrap } from '../components/Page';
import { ProductImage } from '../components/ProductImage';
import { getProduct, getShop, variantLabel } from '../data/catalog';
import { useNow } from '../lib/hooks';
import { ORDER_TABS, OrderTab, STATUS_LABEL, orderStatus, orderTab } from '../lib/orders';
import { Order, useShop } from '../store/useShop';
import { choice } from '../lib/a11y';
import { C, R, themed } from '../theme';
import { t } from '../i18n';

/** Matches the order ID, any item's name, or any shop's name. */
function matches(o: Order, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return (
    o.id.toLowerCase().includes(needle) ||
    o.shops.some((sh) => getShop(sh.shopId).name.toLowerCase().includes(needle) || sh.items.some((l) => l.label.toLowerCase().includes(needle)))
  );
}

export default function Orders() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<OrderTab>(ORDER_TABS.some((t) => t.id === params.tab) ? (params.tab as OrderTab) : 'to_ship');
  const orders = useShop((s) => s.orders);
  const now = useNow(2000);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  // A search looks through every tab, like Shopee's order search.
  const list = query.trim() ? orders.filter((o) => matches(o, query)) : orders.filter((o) => orderTab(orderStatus(o, now)) === tab);
  const reviews = useShop((s) => s.reviews);
  const hasUnrated = (o: (typeof orders)[number]) =>
    o.shops.some((sh) => sh.items.some((l) => !reviews.some((r) => r.key === `${o.id}|${l.key}`)));

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={t("My Purchases")}
        cart
        right={
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            accessibilityLabel={t('Search orders')}
            aria-expanded={searching}
            onPress={() => {
              setSearching((x) => !x);
              setQuery('');
            }}
          >
            <Ionicons name={searching ? 'close' : 'search'} size={22} color={C.primaryText} />
          </Pressable>
        }
      />
      {searching && (
        <View style={{ backgroundColor: C.card }}>
          <Wrap style={styles.searchRow}>
            <Ionicons name="search" size={16} color={C.faint} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              accessibilityLabel={t('Product, shop or order ID')}
              placeholder={t('Product, shop or order ID')}
              placeholderTextColor={C.faint}
              returnKeyType="search"
              style={styles.searchInput}
            />
          </Wrap>
        </View>
      )}
      <View style={{ backgroundColor: C.card }}>
        <Wrap style={[styles.tabs, !!query.trim() && { opacity: 0.4 }]}>
          {ORDER_TABS.map((opt) => (
            <Pressable {...choice('radio', tab === opt.id)} key={opt.id} style={[styles.tab, tab === opt.id && styles.tabOn]} onPress={() => setTab(opt.id)}>
              <Text style={[styles.tabText, tab === opt.id && { color: C.primaryText, fontWeight: '600' }]}>{t(opt.label)}</Text>
            </Pressable>
          ))}
        </Wrap>
      </View>
      <ScrollView>
        <Wrap>
          {list.length === 0 && query.trim() ? (
            <EmptyState icon="search-outline" title={t('No matching orders')} subtitle={t('Try a product name, a shop or an order ID.')} />
          ) : list.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title={t("No orders yet")}
              subtitle={t("Your pretend purchases will show up here.")}
              action={<Button title={t("Start Shopping")} onPress={() => router.navigate('/')} style={{ width: 200 }} />}
            />
          ) : (
            list.map((o) => {
              const status = orderStatus(o, now);
              const first = o.shops[0];
              const item = first.items[0];
              const p = getProduct(item.productId);
              const more = o.shops.reduce((n, s) => n + s.items.length, 0) - 1;
              return (
                <View key={o.id} style={styles.card}>
                  <Pressable accessibilityRole="button" onPress={() => router.push(`/order/${o.id}`)}>
                    <View style={styles.cardHead}>
                      <ShopTag shop={getShop(first.shopId)} />
                      <Text style={{ flex: 1, fontWeight: '600', color: C.text }} numberOfLines={1}>
                        {getShop(first.shopId).name}
                        {o.shops.length > 1 ? ` +${o.shops.length - 1} shop${o.shops.length > 2 ? 's' : ''}` : ''}
                      </Text>
                      <Text style={[styles.status, status === 'cancelled' && { color: C.muted }]}>{t(STATUS_LABEL[status])}</Text>
                    </View>
                    <View style={styles.item}>
                      {p && <ProductImage emoji={p.emoji} gradient={p.gradient} size={72} radius={R.sm} />}
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text numberOfLines={2} style={{ fontSize: 13, color: C.text }}>
                          {t(item.label)}
                        </Text>
                        {!!variantLabel(item.variant) && <Text style={styles.small}>{t('Variation: {v}', { v: variantLabel(item.variant) })}</Text>}
                        <Text style={styles.small}>x{item.qty}</Text>
                      </View>
                    </View>
                    {more > 0 && <Text style={[styles.small, { textAlign: 'center', paddingBottom: 8 }]}>{t(more > 1 ? 'View {n} more items' : 'View {n} more item', { n: more })}</Text>}
                    <View style={styles.total}>
                      <Text style={styles.small}>{t("Order Total:")}</Text>
                      <Price value={o.total} size={15} />
                    </View>
                  </Pressable>
                  {status === 'delivered' && (
                    <View style={styles.ctaRow}>
                      <Text style={[styles.small, { flex: 1, color: C.shipText }]}>{t("Parcel delivered. Open it to complete your order.")}</Text>
                      <Button title={t("Unbox")} icon="gift" small onPress={() => router.push(`/unbox/${o.id}`)} />
                    </View>
                  )}
                  {status === 'completed' && hasUnrated(o) && (
                    <View style={styles.ctaRow}>
                      <Text style={[styles.small, { flex: 1, color: C.coinText }]}>{t("Rate your items to earn coins")}</Text>
                      <Button title={t("Rate")} small onPress={() => router.push(`/rate/${o.id}`)} />
                    </View>
                  )}
                </View>
              );
            })
          )}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  tabs: { flexDirection: 'row' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginVertical: 8, paddingHorizontal: 12, borderRadius: R.pill, backgroundColor: C.surface },
  searchInput: { flex: 1, height: 36, fontSize: 14, color: C.text },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderColor: 'transparent' },
  tabOn: { borderColor: C.primary },
  tabText: { fontSize: 13, color: C.text },
  card: { backgroundColor: C.card, marginTop: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  status: { color: C.primaryText, fontSize: 12, fontWeight: '600' },
  item: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingBottom: 10 },
  small: { fontSize: 12, color: C.muted },
  total: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6, padding: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 12 },
}));
