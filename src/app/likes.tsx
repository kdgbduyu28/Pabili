import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, EmptyState } from '../components/bits';
import { Header, Wrap } from '../components/Page';
import { ProductGrid } from '../components/ProductGrid';
import { Product, getProduct } from '../data/catalog';
import { soldOut } from '../data/extras';
import { unitPrice } from '../data/promos';
import { tap } from '../lib/haptics';
import { useNow } from '../lib/hooks';
import { useShop } from '../store/useShop';
import { C, R, themed } from '../theme';
import { t } from '../i18n';

const LOW_STOCK = 100;

type Filter = 'all' | 'drop' | 'low' | 'out';

const FILTERS: { id: Filter; label: string; test: (p: Product, now: number) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  // A daily drop, flash sale or mega-day price all count as "on sale today".
  { id: 'drop', label: 'Price drop', test: (p, now) => unitPrice(p, {}, now).price < p.price },
  { id: 'low', label: 'Low stock', test: (p, now) => p.stock < LOW_STOCK && !soldOut(p, now) },
  { id: 'out', label: 'Sold out', test: (p, now) => soldOut(p, now) },
];

export default function Likes() {
  const likes = useShop((s) => s.likes);
  const now = useNow(60_000);
  const [filter, setFilter] = useState<Filter>('all');
  const products = useMemo(() => likes.map(getProduct).filter((p): p is Product => !!p), [likes]);
  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, products.filter((p) => f.test(p, now)).length])) as Record<Filter, number>,
    [products, now],
  );
  const shown = useMemo(() => products.filter((p) => FILTERS.find((f) => f.id === filter)!.test(p, now)), [products, filter, now]);

  return (
    <View style={{ flex: 1 }}>
      <Header title={t("My Likes")} cart />
      <ScrollView>
        <Wrap>
          {products.length ? (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {FILTERS.map((f) => {
                  const on = filter === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => {
                        tap();
                        setFilter(f.id);
                      }}
                      style={[styles.chip, on && styles.chipOn]}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: on }}
                    >
                      <Text style={[styles.chipText, on && { color: C.primary, fontWeight: '600' }]}>
                        {t(f.label)} ({counts[f.id]})
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {shown.length ? (
                <ProductGrid products={shown} />
              ) : (
                <EmptyState icon="heart-dislike-outline" title={t("Nothing here right now")} subtitle={t("Check back later; prices and stock change every day.")} />
              )}
            </>
          ) : (
            <EmptyState
              icon="heart-outline"
              title={t("No likes yet")}
              subtitle={t("Tap the heart on any product to save it here.")}
              action={<Button title={t("Discover products")} onPress={() => router.navigate('/')} style={{ width: 200 }} />}
            />
          )}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  chips: { gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: C.card },
  chipOn: { borderColor: C.primary, backgroundColor: C.primarySoft },
  chipText: { fontSize: 13, color: C.text },
}));
