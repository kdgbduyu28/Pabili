import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, EmptyState, SectionTitle } from '../components/bits';
import { Header, Wrap } from '../components/Page';
import { ProductGrid } from '../components/ProductGrid';
import { ProductImage } from '../components/ProductImage';
import { Product, getProduct, similar } from '../data/catalog';
import { COMPARE_MAX, bestPick, compareRows } from '../lib/compare';
import { tap } from '../lib/haptics';
import { useNow } from '../lib/hooks';
import { useShop } from '../store/useShop';
import { C, R, themed } from '../theme';
import { t } from '../i18n';

export default function Compare() {
  const ids = useShop((s) => s.compare);
  const now = useNow(30_000);
  const products = useMemo(() => ids.map(getProduct).filter((p): p is Product => !!p), [ids]);
  const rows = useMemo(() => compareRows(products, now), [products, now]);
  const pick = bestPick(rows, products.length);
  const more = useMemo(
    () => (products.length ? similar(products[products.length - 1], 12).filter((p) => !ids.includes(p.id)).slice(0, 6) : []),
    [products, ids],
  );

  const remove = (id: string) => {
    tap();
    useShop.getState().toggleCompare(id);
  };

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={t('Compare ({n}/{max})', { n: products.length, max: COMPARE_MAX })}
        right={
          products.length > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => useShop.getState().clearCompare()} hitSlop={8}>
              <Text style={styles.clear}>{t('Clear all')}</Text>
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView>
        <Wrap>
          {products.length === 0 ? (
            <EmptyState
              icon="git-compare-outline"
              title={t('Nothing to compare yet')}
              subtitle={t('Tap the compare icon on up to 3 products to see them side by side.')}
              action={<Button title={t('Discover products')} onPress={() => router.navigate('/')} style={{ width: 200 }} />}
            />
          ) : (
            <>
              <View style={styles.table}>
                <View style={styles.row}>
                  <View style={styles.labelCell} />
                  {products.map((p, i) => (
                    <View key={p.id} style={[styles.cell, styles.head, i === pick && styles.pickCol]}>
                      {i === pick && (
                        <View style={styles.pickTag}>
                          <Ionicons name="trophy" size={11} color="#fff" />
                          <Text style={styles.pickText}>{t('Best pick')}</Text>
                        </View>
                      )}
                      <Pressable accessibilityRole="button" onPress={() => router.push(`/product/${p.id}`)} style={{ alignItems: 'center', gap: 6 }}>
                        <ProductImage emoji={p.emoji} gradient={p.gradient} size={64} radius={R.sm} />
                        <Text style={styles.title} numberOfLines={2}>
                          {p.name}
                        </Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" onPress={() => remove(p.id)} hitSlop={8} accessibilityLabel={t('Remove from compare')} style={styles.remove}>
                        <Ionicons name="close-circle" size={20} color={C.faint} />
                      </Pressable>
                    </View>
                  ))}
                </View>
                {rows.map((r, ri) => (
                  <View key={r.label} style={[styles.row, ri % 2 === 1 && { backgroundColor: C.subtle }]}>
                    <View style={styles.labelCell}>
                      <Text style={styles.label}>{t(r.label)}</Text>
                    </View>
                    {r.values.map((v, i) => {
                      const best = r.best.includes(i);
                      return (
                        <View key={i} style={[styles.cell, i === pick && styles.pickCol]}>
                          <Text style={[styles.value, best && styles.best]}>{v}</Text>
                          {best && <Ionicons name="checkmark-circle" size={12} color={C.successText} />}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
              <Text style={styles.note}>
                {products.length < 2
                  ? t('Add another product to see which one wins each row.')
                  : t('Green marks the better value in each row.')}
              </Text>
              {products.length < COMPARE_MAX && more.length > 0 && (
                <>
                  <SectionTitle title={t('SIMILAR ITEMS TO COMPARE')} />
                  <ProductGrid products={more} keyPrefix="cmp" />
                </>
              )}
            </>
          )}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  clear: { color: C.primaryText, fontSize: 14, fontWeight: '600' },
  table: { backgroundColor: C.card, marginTop: 8 },
  row: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  labelCell: { width: 92, paddingHorizontal: 10, paddingVertical: 10, justifyContent: 'center' },
  label: { fontSize: 12, color: C.muted, fontWeight: '600' },
  cell: { flex: 1, paddingHorizontal: 6, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', gap: 2 },
  head: { paddingTop: 22, paddingBottom: 12 },
  pickCol: { backgroundColor: C.primarySoft },
  pickTag: {
    position: 'absolute',
    top: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: C.primary,
    borderRadius: R.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pickText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  remove: { position: 'absolute', top: 2, right: 2 },
  title: { fontSize: 12, color: C.text, textAlign: 'center' },
  value: { fontSize: 13, color: C.text, textAlign: 'center' },
  best: { color: C.successText, fontWeight: '700' },
  note: { fontSize: 12, color: C.muted, textAlign: 'center', paddingVertical: 12, paddingHorizontal: 16 },
}));
