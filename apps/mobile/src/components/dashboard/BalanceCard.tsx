import { StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import AppButton from "../common/AppButton";

interface Props {
  amount: number | null;
  currency: string;
  dueDate?: string;
  onPay: () => void;
}

export default function BalanceCard({ amount, currency, dueDate, onPay }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Account Balance</Text>
      {amount === null ? <Text style={styles.soon}>Your balance will show here soon</Text> : <Text style={styles.amount}>{formatCurrency(amount, currency)}</Text>}
      {dueDate && amount !== null && amount > 0 ? <Text style={styles.due}>Due by {formatDate(dueDate)}</Text> : null}
      {amount === null ? null : <AppButton label="Make Payment" onPress={onPay} style={styles.btn} />}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  soon: { color: COLORS.text, fontSize: 16, fontWeight: "700", marginTop: 8 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    shadowColor: "#0A3D91",
    shadowOpacity: 0.15,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  label: { color: COLORS.textDim, fontSize: 14, fontWeight: "600" },
  amount: { color: COLORS.primaryInk, fontSize: 32, fontWeight: "800", marginTop: 4 },
  due: { color: COLORS.textDim, fontSize: 13, marginTop: 2 },
  btn: { alignSelf: "stretch", marginTop: 16 },
}));
