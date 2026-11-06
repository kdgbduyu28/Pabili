import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, EmptyState } from '../components/bits';
import { Header, Wrap } from '../components/Page';
import { ProductGrid } from '../components/ProductGrid';
import { Product, getProduct } from '../data/catalog';
import { Order, useShop } from '../store/useShop';
import { C, themed } from '../theme';
import { t } from '../i18n';

/** Products from orders that weren't cancelled, most recent purchase first, each once. */
function boughtBefore(orders: Order[]): Product[] {
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const o of orders) {
    if (o.cancelledAt) continue;
    for (const shop of o.shops)
      for (const l of shop.items) {
        if (seen.has(l.productId)) continue;
        seen.add(l.productId);
        const p = getProduct(l.productId);
        if (p) out.push(p);
      }
  }
  return out;
}

export default function BuyAgain() {
  const orders = useShop((s) => s.orders);
  const products = useMemo(() => boughtBefore(orders), [orders]);
  return (
    <View style={{ flex: 1 }}>
      <Header title={t('Buy Again')} cart />
      <ScrollView>
        <Wrap>
          {products.length ? (
            <>
              <Text style={styles.note}>{t('Everything you have "bought" before, at today\'s prices.')}</Text>
              <ProductGrid products={products} keyPrefix="again" />
            </>
          ) : (
            <EmptyState
              icon="repeat-outline"
              title={t('Nothing to buy again yet')}
              subtitle={t('Products from your orders will show up here.')}
              action={<Button title={t('Start Shopping')} onPress={() => router.navigate('/')} style={{ width: 200 }} />}
            />
          )}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  note: { fontSize: 12, color: C.muted, paddingHorizontal: 12, paddingVertical: 10 },
}));
