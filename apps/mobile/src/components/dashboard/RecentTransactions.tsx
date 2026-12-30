import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { themed } from "../../constants/theme";
import { Transaction } from "../../types/dashboard.types";
import TransactionItem from "./TransactionItem";

interface Props {
  transactions: Transaction[];
  onViewAll: () => void;
  limit?: number;
}

export default function RecentTransactions({ transactions, onViewAll, limit = 3 }: Props) {
  const styles = useStyles();
  const items = transactions.slice(0, limit);
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>Recent Activity</Text>
        <TouchableOpacity onPress={onViewAll} hitSlop={8}>
          <Text style={styles.link}>View All →</Text>
        </TouchableOpacity>
      </View>

      {items.length === 0 ? (
        <Text style={styles.empty}>Your bills and payments will show here.</Text>
      ) : (
        items.map((t) => <TransactionItem key={t.id} transaction={t} />)
      )}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: COLORS.text, fontSize: 16, fontWeight: "800" },
  link: { color: COLORS.primaryInk, fontSize: 13.5, fontWeight: "700" },
  empty: { color: COLORS.textDim, marginTop: 12 },
}));
