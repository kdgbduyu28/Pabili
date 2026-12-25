import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, EmptyState } from '../components/bits';
import { Header, Wrap } from '../components/Page';
import { ProductGrid } from '../components/ProductGrid';
import { Product, getProduct } from '../data/catalog';
import { tap } from '../lib/haptics';
import { useShop } from '../store/useShop';
import { toast } from '../store/useUi';
import { C, themed } from '../theme';
import { t } from '../i18n';

export default function RecentlyViewed() {
  const viewed = useShop((s) => s.viewed);
  const products = useMemo(() => viewed.map(getProduct).filter((p): p is Product => !!p), [viewed]);

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={t('Recently Viewed')}
        cart
        right={
          products.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                tap();
                useShop.getState().clearViewed();
                toast('Browsing history cleared', 'trash-outline');
              }}
            >
              <Text style={styles.clear}>{t('Clear')}</Text>
            </Pressable>
          ) : undefined
        }
      />
      <ScrollView>
        <Wrap>
          {products.length ? (
            <>
              <Text style={styles.note}>{t('Your last {n} viewed products, newest first. Kept on this device only.', { n: products.length })}</Text>
              <ProductGrid products={products} keyPrefix="recent" />
            </>
          ) : (
            <EmptyState
              icon="time-outline"
              title={t('No browsing history')}
              subtitle={t('Products you open will show up here.')}
              action={<Button title={t('Discover products')} onPress={() => router.navigate('/')} style={{ width: 200 }} />}
            />
          )}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  clear: { color: C.primaryText, fontSize: 14, fontWeight: '600' },
  note: { fontSize: 12, color: C.muted, paddingHorizontal: 12, paddingVertical: 10 },
}));
