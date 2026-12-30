import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { Bill } from "../../types/services.types";
import { billBalance, effectiveStatus } from "../../utils/billing";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import AppButton from "../common/AppButton";
import StatusBadge from "./StatusBadge";

interface Props {
  bill: Bill | null;
  onClose: () => void;
  onPay: (bill: Bill) => void;
}

export default function BillDetailModal({ bill, onClose, onPay }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const balance = bill ? billBalance(bill) : 0;

  return (
    <Modal visible={!!bill} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          {bill ? (
            <>
              <View style={styles.head}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{bill.period}</Text>
                  <Text style={styles.sub}>
                    Issued {formatDate(bill.issuedDate)} · Due {formatDate(bill.dueDate)}
                  </Text>
                </View>
                <StatusBadge status={effectiveStatus(bill)} />
                <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                  <Ionicons name="close" size={24} color={COLORS.textDim} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 8 }}>
                <View style={styles.readings}>
                  <Reading label="Previous" value={`${bill.previousReading}`} />
                  <Reading label="Current" value={`${bill.currentReading}`} />
                  <Reading label="Used" value={`${bill.consumptionM3} m³`} />
                </View>

                <View style={styles.lines}>
                  {bill.lines.map((l) => (
                    <View key={l.label} style={styles.line}>
                      <Text style={styles.lineLabel}>{l.label}</Text>
                      <Text style={styles.lineValue}>{formatCurrency(l.amount)}</Text>
                    </View>
                  ))}
                  <View style={[styles.line, styles.total]}>
                    <Text style={styles.totalLabel}>Total billed</Text>
                    <Text style={styles.totalValue}>{formatCurrency(bill.amount)}</Text>
                  </View>
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Paid so far</Text>
                    <Text style={styles.lineValue}>{formatCurrency(bill.paidAmount)}</Text>
                  </View>
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Balance</Text>
                    <Text style={[styles.lineValue, balance > 0 && { color: COLORS.danger }]}>
                      {formatCurrency(balance)}
                    </Text>
                  </View>
                </View>

                {balance > 0 ? (
                  <AppButton label={`Pay ${formatCurrency(balance)}`} onPress={() => onPay(bill)} />
                ) : null}
              </ScrollView>
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Reading({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.reading}>
      <Text style={styles.readingLabel}>{label}</Text>
      <Text style={styles.readingValue}>{value}</Text>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,30,60,0.45)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 18,
    maxHeight: "88%",
    gap: 14,
  },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: "800" },
  sub: { color: COLORS.textDim, fontSize: 12.5, marginTop: 2 },
  readings: { flexDirection: "row", gap: 10 },
  reading: { flex: 1, backgroundColor: COLORS.card, borderRadius: 14, padding: 12, alignItems: "center" },
  readingLabel: { color: COLORS.textDim, fontSize: 12, fontWeight: "600" },
  readingValue: { color: COLORS.text, fontSize: 16, fontWeight: "800", marginTop: 2 },
  lines: { backgroundColor: COLORS.card, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, gap: 12 },
  lineLabel: { color: COLORS.textDim, fontSize: 14, flex: 1 },
  lineValue: { color: COLORS.text, fontSize: 14, fontWeight: "700" },
  total: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.border, marginTop: 4 },
  totalLabel: { color: COLORS.text, fontSize: 15, fontWeight: "800" },
  totalValue: { color: COLORS.primaryInk, fontSize: 16, fontWeight: "800" },
}));
