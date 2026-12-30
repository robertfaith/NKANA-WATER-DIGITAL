import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import AppHeader from "../components/common/AppHeader";
import LoadingScreen from "../components/common/LoadingScreen";
import TransactionItem from "../components/dashboard/TransactionItem";
import { themed } from "../constants/theme";
import { getTransactions } from "../services/accountService";
import { Transaction } from "../types/dashboard.types";

export default function TransactionsScreen() {
  const styles = useStyles();
  const [items, setItems] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    try {
      setError(null);
      if (isRefresh) setRefreshing(true);
      setItems(await getTransactions());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load transactions.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={styles.flex}>
      <AppHeader title="Transactions" subtitle="Your bills and payments" />
      {!items && !error ? (
        <LoadingScreen />
      ) : (
        <FlatList
          data={items ?? []}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={() => load(true)}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <TransactionItem transaction={item} />
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>{error ?? "Nothing to show yet. Your bills and payments will appear here."}</Text>
          }
        />
      )}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  list: { padding: 16, paddingBottom: 28 },
  sep: { height: 10 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, paddingHorizontal: 14 },
  empty: { textAlign: "center", color: COLORS.textDim, marginTop: 40, fontSize: 15 },
}));
