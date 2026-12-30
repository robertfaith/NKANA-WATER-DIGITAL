import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/common/AppButton";
import BillDetailModal from "../../components/services/BillDetailModal";
import Notice from "../../components/services/Notice";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import StatusBadge from "../../components/services/StatusBadge";
import { themed, useColors } from "../../constants/theme";
import { PAYMENT_METHODS } from "../../constants/serviceOptions";
import { useCustomerStore } from "../../services/customerStore";
import { Bill } from "../../types/services.types";
import { billBalance, effectiveStatus, latestBill, totalOutstanding } from "../../utils/billing";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

export default function ViewBillsScreen() {
  const styles = useStyles();
  const COLORS = useColors();
  const router = useRouter();
  const { customer, bills, payments } = useCustomerStore();
  const [selected, setSelected] = useState<Bill | null>(null);

  const prepaid = customer.accountType === "prepaid";

  const payAmount = (amount: number) =>
    router.push({ pathname: "/service/make-payment", params: { amount: String(amount) } });

  /* ---------------------------- Prepaid view ---------------------------- */
  if (prepaid) {
    const purchases = payments.filter((p) => p.kind === "credit");
    return (
      <ServiceScreenLayout title="Credit Purchases" subtitle="Prepaid account statement">
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>Water credit remaining</Text>
          <Text style={styles.heroValue}>{customer.waterCreditM3} m³</Text>
          <Text style={styles.heroNote}>Account {customer.accountNumber}</Text>
          <AppButton
            label="Buy Water Credit"
            onPress={() => router.push("/service/make-payment")}
            style={{ alignSelf: "stretch", marginTop: 14 }}
          />
        </View>

        <Notice tone="info">Prepaid accounts do not receive monthly bills. Your credit purchases are listed below.</Notice>

        <Text style={styles.sectionTitle}>Previous purchases</Text>
        {purchases.length === 0 ? <Text style={styles.empty}>No purchases yet.</Text> : null}
        {purchases.map((p) => (
          <View key={p.id} style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: COLORS.infoBg }]}>
              <Ionicons name="water" size={20} color={COLORS.primaryInk} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{formatCurrency(p.amount)}</Text>
              <Text style={styles.rowSub}>
                {formatDate(p.date)} · {PAYMENT_METHODS.find((m) => m.id === p.method)?.label}
              </Text>
              <Text style={styles.rowRef}>{p.reference}</Text>
            </View>
            <Text style={styles.credit}>+{p.creditM3 ?? 0} m³</Text>
          </View>
        ))}
      </ServiceScreenLayout>
    );
  }

  /* --------------------------- Postpaid view ---------------------------- */
  const current = latestBill(bills);
  const outstanding = totalOutstanding(bills);
  const previous = bills.slice(1);

  return (
    <ServiceScreenLayout title="View Bills" subtitle="Postpaid account">
      {current ? (
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={styles.heroLabel}>Current outstanding bill</Text>
            <StatusBadge status={effectiveStatus(current)} />
          </View>
          <Text style={[styles.heroValue, outstanding > 0 && { color: COLORS.danger }]}>
            {formatCurrency(outstanding)}
          </Text>

          <View style={styles.meta}>
            <Meta label="Billing period" value={current.period} />
            <Meta label="Due date" value={formatDate(current.dueDate)} />
            <Meta label="Billed" value={formatCurrency(current.amount)} />
          </View>

          <View style={styles.heroActions}>
            <AppButton
              label={outstanding > 0 ? "Pay now" : "All bills paid"}
              onPress={() => payAmount(outstanding)}
              disabled={outstanding <= 0}
              style={{ flex: 1 }}
            />
            <AppButton label="Details" variant="outline" onPress={() => setSelected(current)} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <Text style={styles.empty}>No bills yet.</Text>
      )}

      <Text style={styles.sectionTitle}>Previous bills</Text>
      {previous.map((b) => (
        <Pressable
          key={b.id}
          onPress={() => setSelected(b)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
        >
          <View style={[styles.rowIcon, { backgroundColor: COLORS.infoBg }]}>
            <Ionicons name="document-text" size={20} color={COLORS.primaryInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>{b.period}</Text>
            <Text style={styles.rowSub}>
              {formatCurrency(b.amount)}
              {billBalance(b) > 0 ? ` · ${formatCurrency(billBalance(b))} due` : ""}
            </Text>
          </View>
          <StatusBadge status={effectiveStatus(b)} />
          <Ionicons name="chevron-forward" size={18} color={COLORS.textFaint} />
        </Pressable>
      ))}

      <BillDetailModal
        bill={selected}
        onClose={() => setSelected(null)}
        onPay={(b) => {
          setSelected(null);
          payAmount(billBalance(b));
        }}
      />
    </ServiceScreenLayout>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  hero: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 18,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroLabel: { color: COLORS.textDim, fontSize: 13.5, fontWeight: "700" },
  heroValue: { color: COLORS.primaryInk, fontSize: 34, fontWeight: "800", marginTop: 4 },
  heroNote: { color: COLORS.textDim, fontSize: 13, marginTop: 2 },
  heroActions: { flexDirection: "row", gap: 10, marginTop: 16 },
  meta: { flexDirection: "row", gap: 8, marginTop: 14, backgroundColor: COLORS.fieldBg, borderRadius: 14, padding: 12 },
  metaItem: { flex: 1 },
  metaLabel: { color: COLORS.textFaint, fontSize: 10.5, fontWeight: "800", letterSpacing: 0.6 },
  metaValue: { color: COLORS.text, fontSize: 13, fontWeight: "800", marginTop: 3 },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: "800", marginTop: 4 },
  empty: { color: COLORS.textDim, fontSize: 14 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 12,
  },
  rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  rowTitle: { color: COLORS.text, fontSize: 15, fontWeight: "800" },
  rowSub: { color: COLORS.textDim, fontSize: 12.5, marginTop: 2 },
  rowRef: { color: COLORS.textFaint, fontSize: 11, marginTop: 2 },
  credit: { color: COLORS.greenInk, fontSize: 14, fontWeight: "800" },
}));
