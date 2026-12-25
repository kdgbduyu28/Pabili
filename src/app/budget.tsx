import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button } from '../components/bits';
import { Header, Wrap, back } from '../components/Page';
import { checkBudget, monthSpent } from '../lib/budget';
import { dateTime, peso } from '../lib/format';
import { success, tap } from '../lib/haptics';
import { useShop } from '../store/useShop';
import { toast } from '../store/useUi';
import { choice, progress } from '../lib/a11y';
import { C, R, themed } from '../theme';
import { t } from '../i18n';

const PRESETS = [3000, 5000, 10000, 20000];

export default function Budget() {
  const budget = useShop((s) => s.budget);
  const orders = useShop((s) => s.orders);
  const [amount, setAmount] = useState(budget ? String(budget) : '');
  const now = Date.now();
  const spent = monthSpent(orders, now);
  const month = new Date(now).toLocaleDateString(undefined, { month: 'long' });
  const from = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
  const thisMonth = orders.filter((o) => o.createdAt >= from && !o.cancelledAt && !o.returnedAt);

  const save = () => {
    const n = Number(amount);
    if (!n) {
      toast('Enter an amount', 'alert-circle');
      return;
    }
    useShop.getState().setBudget(n);
    success();
    toast('Budget saved');
    back();
  };

  const status = budget ? checkBudget(spent, budget) : null;
  const fill = status ? Math.min(100, Math.round(status.pct * 100)) : 0;
  const barColors: readonly [string, string] = status?.level === 'over' ? [C.mall, C.mall] : status?.level === 'near' ? [C.coin, C.accent] : C.grad;

  return (
    <View style={{ flex: 1 }}>
      <Header title={t('Monthly Budget')} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <Wrap style={{ maxWidth: 640, padding: 12, gap: 14 }}>
          <Text style={styles.note}>
            {t("Practice sticking to a budget with pretend money. Checkout warns you before an order goes over it. Nothing real is ever charged.")}
          </Text>

          <View style={styles.card}>
            <Text style={styles.kicker}>{t('Spent in {month}', { month })}</Text>
            <Text style={styles.big}>
              {peso(spent)}
              {budget ? <Text style={styles.of}> / {peso(budget)}</Text> : null}
            </Text>
            {status && (
              <>
                <View {...progress(t('Monthly Budget'), status.pct)} style={styles.track}>
                  <LinearGradient colors={barColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${fill}%` }]} />
                </View>
                <Text style={[styles.small, status.level === 'over' && { color: C.primaryText, fontWeight: '600' }]}>
                  {status.level === 'over'
                    ? t('{amount} over budget', { amount: peso(-status.left) })
                    : t('{amount} left this month', { amount: peso(status.left) })}
                </Text>
              </>
            )}
            {thisMonth.length > 0 && (
              <View style={{ marginTop: 8, gap: 6 }}>
                {thisMonth.slice(0, 5).map((o) => (
                  <Pressable accessibilityRole="button" key={o.id} onPress={() => router.push(`/order/${o.id}`)} style={styles.orderRow}>
                    <Text style={[styles.small, { flex: 1 }]}>{dateTime(o.createdAt)}</Text>
                    <Text style={[styles.small, { color: C.text }]}>{peso(o.total)}</Text>
                  </Pressable>
                ))}
                {thisMonth.length > 5 && <Text style={styles.small}>{t('+{n} more orders', { n: thisMonth.length - 5 })}</Text>}
              </View>
            )}
          </View>

          <View style={styles.presets}>
            {PRESETS.map((p) => {
              const on = Number(amount) === p;
              return (
                <Pressable
                  {...choice('radio', on)}
                  key={p}
                  onPress={() => {
                    tap();
                    setAmount(String(p));
                  }}
                  style={[styles.preset, on && styles.presetOn]}
                >
                  <Text style={[styles.presetText, on && { color: C.primaryText }]}>{peso(p)}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>{t('Budget per month (₱)')}</Text>
            <TextInput
              value={amount}
              onChangeText={(v) => setAmount(v.replace(/\D/g, ''))}
              accessibilityLabel={t('Budget per month (₱)')}
              placeholder="5000"
              placeholderTextColor={C.faint}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
          <Button title={t('Save Budget')} onPress={save} />
          {budget !== null && (
            <Button
              title={t('Remove budget')}
              variant="outline"
              onPress={() => {
                useShop.getState().setBudget(null);
                back();
              }}
            />
          )}
        </Wrap>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => ({
  note: { fontSize: 13, color: C.muted, lineHeight: 19 },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: 14, gap: 6 },
  kicker: { fontSize: 12, color: C.muted, textTransform: 'uppercase', letterSpacing: 1 },
  big: { fontSize: 28, fontWeight: '800', color: C.text },
  of: { fontSize: 15, fontWeight: '500', color: C.muted },
  track: { height: 8, borderRadius: 4, backgroundColor: C.surface, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  small: { fontSize: 12, color: C.muted },
  orderRow: { flexDirection: 'row', alignItems: 'center' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: { flexGrow: 1, minWidth: 70, alignItems: 'center', backgroundColor: C.card, borderRadius: R.md, paddingVertical: 12, borderWidth: 1, borderColor: C.card },
  presetOn: { borderColor: C.primary, backgroundColor: C.primarySoft },
  presetText: { fontSize: 14, fontWeight: '600', color: C.text },
  field: { backgroundColor: C.card, borderRadius: R.sm, paddingHorizontal: 12, paddingVertical: 8 },
  label: { fontSize: 11, color: C.muted },
  input: { fontSize: 15, color: C.text, paddingVertical: 6 },
}));
