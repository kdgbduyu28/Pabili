import Ionicons from '@expo/vector-icons/Ionicons';
import { ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Product, SHOPS, getShop } from '../data/catalog';
import { unitPrice } from '../data/promos';
import { tap } from '../lib/haptics';
import { choice, heading } from '../lib/a11y';
import { C, R, themed } from '../theme';
import { Button, EmptyState } from './bits';
import { Wrap } from './Page';
import { ProductGrid, SortBar, useSorted } from './ProductGrid';
import { Sheet } from './Sheet';
import { t } from '../i18n';

type Filters = {
  min: string;
  max: string;
  rating: number;
  locations: string[];
  mall: boolean;
  cod: boolean;
  freeShip: boolean;
};

const EMPTY: Filters = { min: '', max: '', rating: 0, locations: [], mall: false, cod: false, freeShip: false };
const LOCATIONS = [...new Set(SHOPS.map((s) => s.location))];

function countActive(f: Filters) {
  return (
    (f.min || f.max ? 1 : 0) + (f.rating ? 1 : 0) + (f.locations.length ? 1 : 0) + (f.mall ? 1 : 0) + (f.cod ? 1 : 0) + (f.freeShip ? 1 : 0)
  );
}

function applyFilters(xs: Product[], f: Filters): Product[] {
  const now = Date.now();
  const min = Number(f.min) || 0;
  const max = Number(f.max) || Infinity;
  return xs.filter((p) => {
    const price = unitPrice(p, {}, now).price;
    const shop = getShop(p.shopId);
    return (
      price >= min &&
      price <= max &&
      p.rating >= f.rating &&
      (!f.locations.length || f.locations.includes(shop.location)) &&
      (!f.mall || shop.mall) &&
      (!f.cod || p.cod) &&
      (!f.freeShip || p.freeShipping)
    );
  });
}

/** Sortable, filterable product listing shared by search, category and shop pages. */
export function Browse({ products, top, empty }: { products: Product[]; top?: ReactNode; empty?: ReactNode }) {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [open, setOpen] = useState(false);
  const filtered = useMemo(() => applyFilters(products, filters), [products, filters]);
  const { sort, setSort, sorted } = useSorted(filtered);
  const active = countActive(filters);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView stickyHeaderIndices={top ? [1] : [0]} keyboardShouldPersistTaps="handled">
        {top ? <Wrap>{top}</Wrap> : null}
        <Wrap style={styles.bar}>
          <View style={{ flex: 1 }}>
            <SortBar sort={sort} onChange={setSort} />
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.filterBtn}
            onPress={() => {
              tap();
              setDraft(filters);
              setOpen(true);
            }}
          >
            <Ionicons name="funnel-outline" size={16} color={active ? C.primaryText : C.text} />
            <Text style={[styles.filterText, active > 0 && { color: C.primaryText }]}>{active ? t('Filter ({n})', { n: active }) : t('Filter')}</Text>
          </Pressable>
        </Wrap>
        <Wrap>
          {sorted.length ? (
            <>
              <Text aria-live="polite" style={styles.count}>
                {t(sorted.length === 1 ? '{n} product' : '{n} products', { n: sorted.length })}
              </Text>
              <ProductGrid products={sorted} />
            </>
          ) : (
            (empty ?? (
              <EmptyState
                icon="search"
                title={t("No products found")}
                subtitle={active ? t('Try loosening your filters.') : t('Try a different keyword.')}
                action={active ? <Button title={t("Clear filters")} variant="outline" onPress={() => setFilters(EMPTY)} style={{ width: 180 }} /> : undefined}
              />
            ))
          )}
        </Wrap>
      </ScrollView>

      <Sheet label={t('Search Filter')} open={open} onClose={() => setOpen(false)}>
        <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ padding: 16, gap: 18 }} keyboardShouldPersistTaps="handled">
          <Text {...heading(2)} style={styles.sheetTitle}>{t("Search Filter")}</Text>

          <Group title={t("Price Range (₱)")}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TextInput
                value={draft.min}
                onChangeText={(t) => setDraft((d) => ({ ...d, min: t.replace(/\D/g, '') }))}
                placeholder="MIN"
                accessibilityLabel={t('Lowest price')}
                placeholderTextColor={C.faint}
                keyboardType="number-pad"
                style={styles.input}
              />
              <View style={{ width: 12, height: 1, backgroundColor: C.faint }} />
              <TextInput
                value={draft.max}
                onChangeText={(t) => setDraft((d) => ({ ...d, max: t.replace(/\D/g, '') }))}
                placeholder="MAX"
                accessibilityLabel={t('Highest price')}
                placeholderTextColor={C.faint}
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
          </Group>

          <Group title={t("Rating")}>
            {[4.5, 4, 0].map((r) => (
              <Chip key={r} kind="radio" on={draft.rating === r} onPress={() => setDraft((d) => ({ ...d, rating: r }))}>
                {r ? t('{n} stars & up', { n: r }) : t('Any')}
              </Chip>
            ))}
          </Group>

          <Group title={t("Ships From")}>
            {LOCATIONS.map((l) => {
              const on = draft.locations.includes(l);
              return (
                <Chip
                  key={l}
                  on={on}
                  onPress={() => setDraft((d) => ({ ...d, locations: on ? d.locations.filter((x) => x !== l) : [...d.locations, l] }))}
                >
                  {l}
                </Chip>
              );
            })}
          </Group>

          <Group title={t("Services & Promotions")}>
            <Chip on={draft.mall} onPress={() => setDraft((d) => ({ ...d, mall: !d.mall }))}>
              {t("Pabili Mall")}
            </Chip>
            <Chip on={draft.freeShip} onPress={() => setDraft((d) => ({ ...d, freeShip: !d.freeShip }))}>
              {t("Free Shipping")}
            </Chip>
            <Chip on={draft.cod} onPress={() => setDraft((d) => ({ ...d, cod: !d.cod }))}>
              {t("Cash on Delivery")}
            </Chip>
          </Group>
        </ScrollView>
        <View style={styles.actions}>
          <Button title={t("Reset")} variant="outline" style={{ flex: 1 }} onPress={() => setDraft(EMPTY)} />
          <Button
            title={t("Apply")}
            style={{ flex: 1 }}
            onPress={() => {
              setFilters(draft);
              setOpen(false);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Text {...heading(3)} style={styles.groupTitle}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

function Chip({ on, onPress, children, kind = 'checkbox' }: { on: boolean; onPress: () => void; children: ReactNode; kind?: 'radio' | 'checkbox' }) {
  return (
    <Pressable
      {...choice(kind, on)}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Text style={[styles.chipText, on && { color: C.primaryText, fontWeight: '700' }]}>{children}</Text>
    </Pressable>
  );
}

const styles = themed(() => ({
  bar: { flexDirection: 'row', backgroundColor: C.card },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 1,
    borderColor: C.line,
  },
  filterText: { fontSize: 13, color: C.text },
  count: { color: C.muted, fontSize: 12, paddingHorizontal: 12, paddingTop: 8 },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  groupTitle: { fontSize: 14, fontWeight: '600', color: C.text },
  input: { flex: 1, backgroundColor: C.surface, borderRadius: R.sm, paddingHorizontal: 12, height: 38, fontSize: 14, color: C.text, textAlign: 'center' },
  chip: { backgroundColor: C.surface, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: C.surface },
  chipOn: { backgroundColor: C.primarySoft, borderColor: C.primary },
  chipText: { fontSize: 13, color: C.text },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 8 },
}));
