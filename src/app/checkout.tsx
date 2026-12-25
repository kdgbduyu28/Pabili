import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddressCard } from '../components/AddressCard';
import { Price, ShopTag } from '../components/bits';
import { Coin, IconName } from '../components/Icon';
import { Header, Wrap } from '../components/Page';
import { ProductImage } from '../components/ProductImage';
import { Sheet } from '../components/Sheet';
import { variantLabel } from '../data/catalog';
import { VOUCHERS } from '../data/promos';
import { EXPRESS_FEE, bestVoucher, computeCheckout, deliveryDays, voucherEligible, voucherSaving } from '../lib/checkout';
import { checkBudget, monthSpent } from '../lib/budget';
import { deliveryWindow, peso } from '../lib/format';
import { success, tap } from '../lib/haptics';
import { WRAPS } from '../data/extras';
import { play } from '../lib/sound';
import { Gift, PATIENCE_COINS, addressBook, defaultAddress, plainAddress, useShop } from '../store/useShop';
import { toast } from '../store/useUi';
import { choice, heading } from '../lib/a11y';
import { C, R, themed } from '../theme';
import { t } from '../i18n';

const PAYMENTS: { id: string; icon: IconName; name: string; note: string }[] = [
  { id: 'pretend', icon: 'sparkles', name: 'Pretend Pay', note: 'Recommended • Always approved' },
  { id: 'coi', icon: 'cloud-outline', name: 'Cash on Imagination', note: 'Pay the rider with good vibes' },
  { id: 'iou', icon: 'document-text-outline', name: 'IOU to Myself', note: '0% interest, forever' },
];

export default function Checkout() {
  const insets = useSafeAreaInsets();
  const draft = useShop((s) => s.draft);
  const address = useShop((s) => s.address);
  const addresses = useShop((s) => s.addresses);
  const defaultAddressId = useShop((s) => s.defaultAddressId);
  const book = addressBook({ address, addresses, defaultAddressId });
  const def = defaultAddress({ address, addresses, defaultAddressId });
  // Picking another address here only changes where this order goes, like Shopee.
  const [shipToId, setShipToId] = useState<string | null>(null);
  const [addrOpen, setAddrOpen] = useState(false);
  const shipTo = book.find((a) => a.id === shipToId) ?? def;
  const coins = useShop((s) => s.coins);
  const budget = useShop((s) => s.budget);
  const orders = useShop((s) => s.orders);
  const claimed = useShop((s) => s.claimed);
  const shopVouchers = useShop((s) => s.shopVouchers);
  const [express, setExpress] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [useCoins, setUseCoins] = useState(false);
  const [payment, setPayment] = useState(PAYMENTS[0].id);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [gifting, setGifting] = useState(false);
  const [gift, setGift] = useState<Gift>({ to: '', message: '', wrap: WRAPS[0].id });

  const lines = draft?.lines ?? [];
  const myVouchers = VOUCHERS.filter((v) => claimed.includes(v.id));
  const slash = !!draft?.slash;
  const patience = !!draft?.patience;
  const voucherOpts = { coins, express, shopVouchers, freeShipping: slash };
  const [voucherId, setVoucherId] = useState<string | null>(() => bestVoucher(myVouchers, lines, voucherOpts)?.id ?? null);
  const voucher = myVouchers.find((v) => v.id === voucherId) ?? null;

  const sum = useMemo(
    () => computeCheckout(lines, { voucher, useCoins, coins, express, shopVouchers, freeShipping: slash }),
    [lines, voucher, useCoins, coins, express, shopVouchers, slash],
  );

  // placeOrder clears the draft; don't bounce to the cart while we navigate to the order.
  if ((!draft || !lines.length) && !placing) return <Redirect href="/cart" />;

  const place = () => {
    if (placing) return;
    tap();
    setPlacing(true);
    // A short pause sells the "processing payment" moment.
    setTimeout(() => {
      const order = useShop.getState().placeOrder(sum, {
        payment: PAYMENTS.find((p) => p.id === payment)!.name,
        messages,
        address: plainAddress(shipTo),
        gift: gifting ? { ...gift, to: gift.to.trim() || t('Someone special'), message: gift.message.trim() } : undefined,
      });
      if (gifting) useShop.getState().bumpStat('gifts');
      if (patience) toast('Patience bonus: +10 Pabili Coins', 'coin');
      play('chaching');
      success();
      router.replace(`/order/${order.id}?celebrate=1`);
    }, 1400);
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title={t("Checkout")} />
      <ScrollView contentContainerStyle={{ paddingBottom: 90 + insets.bottom }}>
        <Wrap>
          {(sum.megaLive || slash) && (
            <LinearGradient colors={C.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.promo}>
              <Ionicons name={slash ? 'cut' : 'sparkles'} size={18} color="#fff" />
              <Text style={styles.promoText}>
                {slash ? t('Slash It prize: this one is free, shipping included!') : t('Mega Day: free shipping on everything + 2x coins')}
              </Text>
            </LinearGradient>
          )}
          {budget !== null && <BudgetNote budget={budget} spent={monthSpent(orders)} adding={sum.total} />}
          <Pressable accessibilityRole="button" style={styles.address} onPress={() => setAddrOpen(true)} accessibilityLabel={`${t('Change delivery address')}: ${shipTo.name}, ${shipTo.line1}, ${shipTo.city}`}>
            <Ionicons name="location-outline" size={20} color={C.primaryText} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.text, fontSize: 14 }}>
                <Text style={{ fontWeight: '600' }}>{shipTo.name}</Text> <Text style={{ color: C.muted }}>{shipTo.phone}</Text>
              </Text>
              <Text style={styles.small}>{shipTo.line1}</Text>
              <Text style={styles.small}>{shipTo.city}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={C.faint} />
          </Pressable>
          <AirmailStripe />

          {sum.groups.map((g) => {
            const [d1, d2] = deliveryDays(g.shop, g.express);
            return (
              <View key={g.shop.id} style={styles.card}>
                <View style={styles.shopRow}>
                  <ShopTag shop={g.shop} />
                  <Text {...heading(2)} style={{ fontWeight: '600', color: C.text }}>{g.shop.name}</Text>
                </View>
                {g.lines.map((l) => (
                  <View key={l.key} style={styles.item}>
                    <ProductImage emoji={l.product.emoji} gradient={l.product.gradient} size={64} radius={R.sm} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text numberOfLines={1} style={{ fontSize: 13, color: C.text }}>
                        {l.product.title}
                      </Text>
                      {!!variantLabel(l.variant) && <Text style={styles.small}>{t('Variation: {v}', { v: variantLabel(l.variant) })}</Text>}
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Price value={l.unitPrice} size={14} color={C.text} style={{ fontWeight: '400' }} />
                        {l.unitOriginal > l.unitPrice && <Text style={styles.orig}>{peso(l.unitOriginal)}</Text>}
                        <View style={{ flex: 1 }} />
                        <Text style={styles.small}>x{l.qty}</Text>
                      </View>
                      {l.bundlePct > 0 && <Text style={styles.deal}>{t('Bundle Deal: {pct}% off for buying {n}', { pct: l.bundlePct, n: l.qty })}</Text>}
                    </View>
                  </View>
                ))}
                {g.shopVoucherDiscount > 0 && (
                  <View style={styles.msgRow}>
                    <Ionicons name="pricetag-outline" size={16} color={C.primaryText} />
                    <Text style={{ flex: 1, fontSize: 13, color: C.text }}>{t("Shop Voucher")}</Text>
                    <Text style={{ fontSize: 13, color: C.primaryText }}>-{peso(g.shopVoucherDiscount)}</Text>
                  </View>
                )}
                <View style={styles.msgRow}>
                  <Text style={{ fontSize: 13, color: C.text }}>{t("Message for Seller")}</Text>
                  <TextInput
                    accessibilityLabel={t('Message for {shop}', { shop: g.shop.name })}
                    placeholder={t("Please leave a message")}
                    placeholderTextColor={C.faint}
                    value={messages[g.shop.id] ?? ''}
                    onChangeText={(t) => setMessages((m) => ({ ...m, [g.shop.id]: t }))}
                    style={styles.msgInput}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  style={styles.shipping}
                  onPress={() => {
                    tap();
                    setExpress((e) => ({ ...e, [g.shop.id]: !e[g.shop.id] }));
                  }}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontSize: 13, color: C.shipText, fontWeight: '600' }}>
                      {t('Shipping Option:')} {g.express ? t("Express") : t("Standard Local")}
                    </Text>
                    <Text style={styles.small}>{t('Get by {date}', { date: deliveryWindow(d1, d2) })}</Text>
                    {g.freeShip === 'threshold' && <Text style={[styles.small, { color: C.shipText }]}>{t('Free shipping unlocked: you spent ₱499+ in this shop')}</Text>}
                    {!g.freeShip && !slash && (
                      <Text style={[styles.small, { color: C.preferredText }]}>{t('Add {amount} more from this shop for free shipping', { amount: peso(g.freeShipGap) })}</Text>
                    )}
                    <Text style={[styles.small, { color: C.shipText }]}>{t('Tap to switch to {option}', { option: g.express ? t('Standard') : t('Express (+{fee})', { fee: peso(EXPRESS_FEE) }) })}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    {g.shippingDiscount > 0 && <Text style={styles.strike}>{peso(g.shippingFee)}</Text>}
                    <Text style={{ fontSize: 13, color: C.text }}>
                      {g.shippingDiscount >= g.shippingFee ? t('FREE') : peso(g.shippingFee - g.shippingDiscount)}
                    </Text>
                  </View>
                </Pressable>
                <View style={styles.subtotal}>
                  <Text style={styles.small}>
                    Order Total ({g.lines.reduce((s, l) => s + l.qty, 0)} item{g.lines.reduce((s, l) => s + l.qty, 0) > 1 ? 's' : ''}):
                  </Text>
                  <Price value={g.subtotal - g.shopVoucherDiscount + g.shippingFee - g.shippingDiscount} size={15} />
                </View>
              </View>
            );
          })}

          <View style={styles.card}>
            <Pressable accessibilityRole="button" aria-expanded={voucherOpen} style={styles.optRow} onPress={() => setVoucherOpen((o) => !o)}>
              <Ionicons name="ticket-outline" size={20} color={C.primaryText} />
              <Text style={styles.optTitle}>{t("Pabili Voucher")}</Text>
              <Text style={[styles.small, sum.voucher && { color: C.primaryText }]}>
                {sum.voucher ? t(sum.voucher.title) : myVouchers.length ? t('Select voucher') : t('No vouchers claimed')}
              </Text>
              <Ionicons name={voucherOpen ? 'chevron-up' : 'chevron-down'} size={16} color={C.faint} />
            </Pressable>
            {voucherOpen && (
              <Animated.View entering={FadeIn} style={{ paddingHorizontal: 12, paddingBottom: 12, gap: 8 }}>
                {myVouchers.length === 0 && (
                  <Pressable accessibilityRole="button" onPress={() => router.push('/vouchers')}>
                    <Text style={{ color: C.primaryText, fontSize: 13 }}>{t("Claim vouchers first ›")}</Text>
                  </Pressable>
                )}
                {myVouchers.map((v) => {
                  const eligible = !slash && voucherEligible(v, sum.subtotal - sum.shopVoucherDiscount);
                  const ok = eligible && voucherSaving(v, lines, voucherOpts) > 0;
                  const on = sum.voucher?.id === v.id;
                  return (
                    <Pressable
                      {...choice('checkbox', on)}
                      key={v.id}
                      disabled={!ok}
                      onPress={() => {
                        tap();
                        setVoucherId(on ? null : v.id);
                      }}
                      style={[styles.voucher, on && { borderColor: C.primary, backgroundColor: C.primarySoft }, !ok && { opacity: 0.45 }]}
                    >
                      <Ionicons name={v.kind === 'shipping' ? 'car' : 'ticket'} size={22} color={v.kind === 'shipping' ? C.shipText : C.primaryText} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '700', color: C.text }}>{t(v.title)}</Text>
                        <Text style={styles.small}>
                          {ok
                            ? t(v.subtitle)
                            : slash
                              ? t('Not needed, this order is free')
                              : eligible
                                ? t('Shipping on this order is already free')
                                : v.megaOnly && !sum.megaLive
                                ? t('Usable on Mega Day only')
                                : t('Spend {amount} more to use', { amount: peso(v.minSpend - (sum.subtotal - sum.shopVoucherDiscount)) })}
                        </Text>
                      </View>
                      <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? C.primaryText : C.faint} />
                    </Pressable>
                  );
                })}
              </Animated.View>
            )}
            <View style={styles.optRow}>
              <Coin size={20} />
              <Text style={styles.optTitle}>
                {t('Use {n} Pabili Coins', { n: Math.min(coins, Math.floor((sum.total + sum.coinsUsed) * 0.5)) })}
              </Text>
              <Text style={styles.small}>[{t('{n} available', { n: coins })}]</Text>
              <Switch
                accessibilityLabel={t('Use Pabili Coins')}
                value={useCoins}
                onValueChange={(v) => {
                  tap();
                  setUseCoins(v);
                }}
                disabled={coins === 0}
                trackColor={{ true: C.primary, false: '#D4D4D8' }}
                thumbColor="#fff"
              />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.optRow}>
              <Ionicons name="gift-outline" size={20} color={C.primaryText} />
              <Text style={styles.optTitle}>{t("Send as a gift")}</Text>
              <Switch
                accessibilityLabel={t('Send as a gift')}
                value={gifting}
                onValueChange={(v) => {
                  tap();
                  setGifting(v);
                }}
                trackColor={{ true: C.primary, false: '#D4D4D8' }}
                thumbColor="#fff"
              />
            </View>
            {gifting && (
              <Animated.View entering={FadeIn} style={{ padding: 12, gap: 10 }}>
                <TextInput
                  value={gift.to}
                  onChangeText={(to) => setGift((g) => ({ ...g, to }))}
                  accessibilityLabel={t("Recipient's name")}
                  autoComplete="off"
                  placeholder={t("Recipient's name")}
                  placeholderTextColor={C.faint}
                  style={styles.giftInput}
                />
                <TextInput
                  value={gift.message}
                  onChangeText={(message) => setGift((g) => ({ ...g, message }))}
                  accessibilityLabel={t("Write a message for the gift card")}
                  placeholder={t("Write a message for the gift card")}
                  placeholderTextColor={C.faint}
                  multiline
                  maxLength={200}
                  style={[styles.giftInput, { minHeight: 64, textAlignVertical: 'top' }]}
                />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {WRAPS.map((w) => (
                    <Pressable
                      {...choice('radio', gift.wrap === w.id)}
                      key={w.id}
                      onPress={() => {
                        tap();
                        setGift((g) => ({ ...g, wrap: w.id }));
                      }}
                      style={[styles.wrapChip, gift.wrap === w.id && { borderColor: C.primary }]}
                    >
                      <LinearGradient colors={w.colors} style={styles.wrapSwatch}>
                        <View style={[styles.wrapRibbon, { backgroundColor: w.ribbon }]} />
                      </LinearGradient>
                      <Text style={{ fontSize: 12, color: C.text, fontWeight: gift.wrap === w.id ? '700' : '400' }}>{t(w.name)}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.small}>{t("Free gift wrap. You'll get a link to send so they can unwrap it on their phone.")} {t('The name and message are part of that link, and nothing real is sent.')}</Text>
              </Animated.View>
            )}
          </View>

          <View style={styles.card}>
            <Text {...heading(2)} style={[styles.optTitle, { padding: 12, paddingBottom: 4 }]}>{t("Payment Method")}</Text>
            <Text style={[styles.small, { paddingHorizontal: 12, paddingBottom: 12 }]}>
              {t('All of these are pretend and charge ₱0. Pabili never asks for card, bank or e-wallet details, so never type them here.')}
            </Text>
            {PAYMENTS.map((p) => {
              const on = payment === p.id;
              return (
                <Pressable
                  {...choice('radio', on)}
                  key={p.id}
                  style={styles.payRow}
                  onPress={() => {
                    tap();
                    setPayment(p.id);
                  }}
                >
                  <Ionicons name={p.icon} size={22} color={C.primaryText} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontSize: 14 }}>{t(p.name)}</Text>
                    <Text style={styles.small}>{t(p.note)}</Text>
                  </View>
                  <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? C.primaryText : C.faint} />
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.card, { padding: 12, gap: 8 }]}>
            <Text {...heading(2)} style={styles.optTitle}>{t("Payment Details")}</Text>
            <Line label={t("Merchandise Subtotal")} value={peso(sum.subtotal + sum.bundleDiscount)} />
            {sum.bundleDiscount > 0 && <Line label={t("Bundle Deals")} value={`-${peso(sum.bundleDiscount)}`} accent />}
            {sum.shopVoucherDiscount > 0 && <Line label={t("Shop Vouchers")} value={`-${peso(sum.shopVoucherDiscount)}`} accent />}
            <Line label={t("Shipping Subtotal")} value={peso(sum.shippingTotal)} />
            {sum.shippingDiscount > 0 && <Line label={t("Shipping Discount")} value={`-${peso(sum.shippingDiscount)}`} accent />}
            {sum.voucherDiscount > 0 && <Line label={t("Voucher Discount")} value={`-${peso(sum.voucherDiscount)}`} accent />}
            {sum.coinsUsed > 0 && <Line label={t("Coins Redeemed")} value={`-${peso(sum.coinsUsed)}`} accent />}
            <View style={styles.totalRow}>
              <Text style={{ fontSize: 15, color: C.text }}>{t("Total Payment")}</Text>
              <Price value={sum.total} size={18} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Coin size={14} />
              <Text style={[styles.small, { color: C.coinText }]}>{t("You'll earn {n} Pabili Coins with this order", { n: sum.coinsEarned + (patience ? PATIENCE_COINS : 0) })}</Text>
            </View>
          </View>
          <Text style={styles.disclaimer}>
            {t('Pabili is a pretend shop. Placing an order never charges you, and nothing will be delivered.')}
          </Text>
        </Wrap>
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
        <Wrap style={styles.barRow}>
          <View style={{ flex: 1, alignItems: 'flex-end', marginRight: 12 }}>
            <Text aria-live="polite" style={{ fontSize: 13, color: C.text }}>
              {t('Total Payment')} <Text style={{ color: C.primaryText, fontSize: 18, fontWeight: '700' }}>{peso(sum.total)}</Text>
            </Text>
            {sum.saved > 0 && <Text style={{ fontSize: 11, color: C.primaryText }}>{t('Saved {amount}', { amount: peso(sum.saved) })}</Text>}
          </View>
          <Pressable accessibilityRole="button" onPress={place} style={styles.placeBtn}>
            <Text style={styles.placeText}>{t("Place Order")}</Text>
          </Pressable>
        </Wrap>
      </View>

      <Sheet label={t('Select Address')} open={addrOpen} onClose={() => setAddrOpen(false)}>
        <View style={styles.sheetHead}>
          <Text {...heading(2)} style={styles.sheetTitle}>{t('Select Address')}</Text>
          <Pressable accessibilityRole="button" onPress={() => setAddrOpen(false)} hitSlop={10} accessibilityLabel={t('Close')}>
            <Ionicons name="close" size={22} color={C.muted} />
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 420 }}>
          {book.map((a) => {
            const on = a.id === shipTo.id;
            return (
              <AddressCard
                key={a.id}
                address={a}
                isDefault={a.id === def.id}
                checked={on}
                onPress={() => {
                  tap();
                  setShipToId(a.id);
                  setAddrOpen(false);
                }}
                left={<Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? C.primaryText : C.faint} />}
              />
            );
          })}
        </ScrollView>
        <Pressable
          accessibilityRole="button"
          style={styles.manage}
          onPress={() => {
            setAddrOpen(false);
            router.push('/address');
          }}
        >
          <Ionicons name="add-circle-outline" size={18} color={C.primaryText} />
          <Text style={{ color: C.primaryText, fontWeight: '600' }}>{t('Add or edit addresses')}</Text>
        </Pressable>
      </Sheet>

      {placing && (
        <Animated.View entering={FadeIn} style={styles.processing}>
          <View accessibilityRole="alert" style={styles.processingBox}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={{ color: '#fff', marginTop: 12, textAlign: 'center' }}>{t("Processing your pretend payment…")}</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

function BudgetNote({ budget, spent, adding }: { budget: number; spent: number; adding: number }) {
  const b = checkBudget(spent, budget, adding);
  const tone = b.level === 'over' ? C.primaryText : b.level === 'near' ? C.coinText : C.muted;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/budget')}
      style={[styles.budget, b.level !== 'ok' && { backgroundColor: b.level === 'over' ? C.primarySoft : C.coinSoft }]}
    >
      <Ionicons name={b.level === 'ok' ? 'wallet-outline' : 'warning-outline'} size={18} color={tone} />
      <Text style={[styles.small, { flex: 1, color: tone }]}>
        {b.level === 'over'
          ? t('This order puts you {amount} over your {budget} monthly budget.', { amount: peso(-b.left), budget: peso(budget) })
          : b.level === 'near'
            ? t("After this order you'll have used {pct}% of your monthly budget.", { pct: Math.round(b.pct * 100) })
            : t('{amount} of your {budget} budget left after this order.', { amount: peso(b.left), budget: peso(budget) })}
      </Text>
    </Pressable>
  );
}

function Line({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={styles.small}>{label}</Text>
      <Text style={[styles.small, accent && { color: C.primaryText }]}>{value}</Text>
    </View>
  );
}

function AirmailStripe() {
  return (
    <View style={{ flexDirection: 'row', height: 3, overflow: 'hidden', marginBottom: 8 }}>
      {Array.from({ length: 60 }, (_, i) => (
        <LinearGradient
          key={i}
          colors={i % 2 ? ['#38BDF8', '#38BDF8'] : [C.primary, C.primary]}
          style={{ width: 28, height: 3, marginRight: 6, transform: [{ skewX: '-45deg' }] }}
        />
      ))}
    </View>
  );
}


const styles = themed(() => ({
  budget: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 1 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  sheetTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: C.text },
  manage: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 14 },
  address: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, padding: 14 },
  card: { backgroundColor: C.card, marginBottom: 8 },
  small: { fontSize: 12, color: C.muted },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  item: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: C.subtle },
  orig: { fontSize: 11, color: C.faint, textDecorationLine: 'line-through', marginLeft: 6 },
  msgRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  msgInput: { flex: 1, textAlign: 'right', fontSize: 13, color: C.text, paddingVertical: 4 },
  shipping: { flexDirection: 'row', backgroundColor: C.shipBg, borderColor: C.line, borderWidth: 1, margin: 12, padding: 10, borderRadius: R.sm },
  strike: { fontSize: 11, color: C.faint, textDecorationLine: 'line-through' },
  subtotal: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  optTitle: { flex: 1, fontSize: 14, color: C.text, fontWeight: '500' },
  voucher: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: R.sm, padding: 10 },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  promo: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  promoText: { color: '#fff', fontWeight: '700', fontSize: 13, flex: 1 },
  deal: { fontSize: 11, color: C.primaryText },
  giftInput: { borderWidth: 1, borderColor: C.line, borderRadius: R.sm, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: C.text },
  wrapChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: C.line, borderRadius: R.pill, paddingRight: 10, padding: 3 },
  wrapSwatch: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  wrapRibbon: { width: 4, height: 24 },
  disclaimer: { fontSize: 11, color: C.faint, textAlign: 'center', paddingHorizontal: 24, paddingVertical: 8 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.card, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.line },
  barRow: { flexDirection: 'row', alignItems: 'center', height: 60 },
  placeBtn: { backgroundColor: C.primary, alignSelf: 'stretch', justifyContent: 'center', paddingHorizontal: 28 },
  placeText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  processing: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  processingBox: { backgroundColor: 'rgba(20,20,20,0.85)', borderRadius: 12, padding: 24, width: 220, alignItems: 'center' },
}));
