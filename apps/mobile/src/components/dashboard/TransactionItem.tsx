import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/colors";
import { Transaction } from "../../types/dashboard.types";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

export default function TransactionItem({ transaction: t }: { transaction: Transaction }) {
  const isPayment = t.type === "payment";
  const failed = t.status === "failed";
  const pending = t.status === "pending";

  return (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: isPayment ? COLORS.successBg : COLORS.infoBg }]}>
        <Ionicons
          name={isPayment ? "checkmark-circle" : "receipt-outline"}
          size={22}
          color={isPayment ? COLORS.green : COLORS.primary}
        />
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{t.title}</Text>
        <Text style={styles.date}>
          {formatDate(t.date)}
          {pending ? "  ·  Pending" : ""}
          {failed ? "  ·  Failed" : ""}
        </Text>
      </View>

      <Text
        style={[
          styles.amount,
          isPayment && !failed && { color: COLORS.green },
          failed && { color: COLORS.danger },
        ]}
      >
        {isPayment ? "+" : ""}
        {formatCurrency(t.amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  body: { flex: 1 },
  title: { color: COLORS.text, fontSize: 14.5, fontWeight: "700" },
  date: { color: COLORS.textDim, fontSize: 12.5, marginTop: 2 },
  amount: { color: COLORS.text, fontSize: 14.5, fontWeight: "800" },
});
