import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import AppButton from "../components/common/AppButton";
import LoadingScreen from "../components/common/LoadingScreen";
import AccountCard from "../components/dashboard/AccountCard";
import AnnouncementCard from "../components/dashboard/AnnouncementCard";
import BalanceCard from "../components/dashboard/BalanceCard";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import QuickActions from "../components/dashboard/QuickActions";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import UsageCard from "../components/dashboard/UsageCard";
import { COLORS } from "../constants/colors";
import { getDashboard } from "../services/accountService";
import { ApiError, clearToken } from "../services/api";
import { useUnreadCount } from "../services/notificationStore";
import { DashboardData, QuickActionKey } from "../types/dashboard.types";

const comingSoon = (title: string) => Alert.alert(title, "This feature is coming soon.");

export default function DashboardScreen() {
  const router = useRouter();
  const unreadCount = useUnreadCount();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        setError(null);
        if (isRefresh) setRefreshing(true);
        setData(await getDashboard());
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          await clearToken();
          router.replace("/");
          return;
        }
        setError(e instanceof Error ? e.message : "Could not load your dashboard.");
      } finally {
        setRefreshing(false);
      }
    },
    [router],
  );

  useEffect(() => {
    load();
  }, [load]);

  const onQuickAction = (key: QuickActionKey) => {
    switch (key) {
      case "history":
        return router.push("/transactions");
      case "account":
        return router.push("/profile");
      case "consumption":
        return router.push("/service/consumption");
      case "complaints":
        return router.push("/service/submit-complaint");
    }
  };

  if (!data && !error) return <LoadingScreen message="Loading your account…" />;

  if (!data) {
    return (
      <View style={styles.errorWrap}>
        <Text style={styles.errorText}>{error}</Text>
        <AppButton label="Try again" onPress={() => load()} style={{ alignSelf: "stretch" }} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
    >
      <DashboardHeader
        fullName={data.user.fullName}
        hasNotifications={unreadCount > 0}
        onBellPress={() => router.push("/notifications")}
        onMenuPress={() => router.push("/services")}
      />

      <View style={styles.body}>
        <BalanceCard
          amount={data.balance.amount}
          currency={data.balance.currency}
          dueDate={data.balance.dueDate}
          onPay={() => router.push("/service/make-payment")}
        />
        <AccountCard account={data.account} />
        <QuickActions onSelect={onQuickAction} />
        <UsageCard data={data.usage} />
        <RecentTransactions
          transactions={data.transactions}
          onViewAll={() => router.push("/transactions")}
        />
        {data.announcements.map((a) => (
          <AnnouncementCard key={a.id} announcement={a} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingBottom: 28 },
  body: { marginTop: -48, paddingHorizontal: 16, gap: 16 },
  errorWrap: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  errorText: { color: COLORS.danger, fontSize: 15, textAlign: "center", fontWeight: "600" },
});
