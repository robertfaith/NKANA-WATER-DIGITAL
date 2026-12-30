import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AppHeader from "../components/common/AppHeader";
import { themed, useColors } from "../constants/theme";
import { useCategoryMeta, CATEGORY_ORDER, FILTERS } from "../services/notificationCategories";
import { groupNotifications } from "../services/notificationGroups";
import { notificationStore, useNotifications } from "../services/notificationStore";
import { formatRelativeTime } from "../services/formatRelativeTime";
import { NotificationFilter } from "../services/notifications.types";

export default function NotificationsScreen() {
  const styles = useStyles();
  const CATEGORY_META = useCategoryMeta();
  const COLORS = useColors();
  const router = useRouter();
  const { items, prefs, status, error } = useNotifications();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void notificationStore.load();
  }, []);

  const visibleItems = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "unread") return items.filter((item) => !item.read);
    return items.filter((item) => item.category === filter);
  }, [filter, items]);

  const groups = groupNotifications(visibleItems);

  const refresh = async () => {
    setRefreshing(true);
    await notificationStore.load();
    setRefreshing(false);
  };

  const remove = (id: string) => {
    const removed = notificationStore.remove(id);
    if (!removed) return;
    Alert.alert("Notification removed", "Undo this change?", [
      { text: "Cancel", style: "cancel" },
      { text: "Undo", onPress: () => notificationStore.restore(removed) },
    ]);
  };

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Notifications"
        subtitle={`${items.filter((item) => !item.read).length} unread`}
        icon="notifications-outline"
        right={
          <TouchableOpacity
            onPress={() => notificationStore.markAllRead()}
            disabled={items.every((item) => item.read)}
            style={styles.markAll}
          >
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((option) => (
            <TouchableOpacity
              key={option.id}
              onPress={() => setFilter(option.id)}
              style={[styles.filter, filter === option.id && styles.filterActive]}
            >
              <Text style={[styles.filterText, filter === option.id && styles.filterTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {status === "loading" ? <Text style={styles.status}>Loading notifications…</Text> : null}
        {status === "error" ? <Text style={styles.error}>{error}</Text> : null}

        {groups.map((group) => (
          <View key={group.label} style={styles.section}>
            <Text style={styles.groupLabel}>{group.label}</Text>
            {group.items.map((item) => {
              const meta = CATEGORY_META[item.category];
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => notificationStore.markRead(item.id)}
                  style={[styles.notification, !item.read && styles.notificationUnread]}
                >
                  <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
                    <Ionicons name={meta.icon} size={22} color={meta.color} />
                  </View>
                  <View style={styles.notificationBody}>
                    <View style={styles.titleRow}>
                      <Text style={styles.notificationTitle}>{item.title}</Text>
                      {!item.read ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.notificationText}>{item.body}</Text>
                    <Text style={styles.time}>{formatRelativeTime(item.createdAt)}</Text>
                    {item.action ? (
                      <TouchableOpacity
                        onPress={() => {
                          notificationStore.markRead(item.id);
                          router.push(item.action!.route as never);
                        }}
                        style={styles.action}
                      >
                        <Text style={styles.actionText}>{item.action.label}</Text>
                        <Ionicons name="chevron-forward" size={16} color={COLORS.primaryInk} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    hitSlop={8}
                    onPress={() => remove(item.id)}
                    style={styles.remove}
                    accessibilityLabel={`Remove ${item.title}`}
                  >
                    <Ionicons name="close" size={18} color={COLORS.textFaint} />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}

        {visibleItems.length === 0 && status !== "loading" ? (
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={42} color={COLORS.textFaint} />
            <Text style={styles.emptyTitle}>No notifications</Text>
            <Text style={styles.emptyText}>There are no notifications for this filter.</Text>
          </View>
        ) : null}

        <View style={styles.preferences}>
          <Text style={styles.preferencesTitle}>Notification preferences</Text>
          {CATEGORY_ORDER.map((category) => (
            <View key={category} style={styles.preferenceRow}>
              <View style={styles.preferenceText}>
                <Text style={styles.preferenceLabel}>{CATEGORY_META[category].label}</Text>
                <Text style={styles.preferenceDescription}>{CATEGORY_META[category].description}</Text>
              </View>
              <Switch
                value={prefs[category]}
                onValueChange={(enabled) => notificationStore.setPref(category, enabled)}
                trackColor={{ false: COLORS.border, true: "#77A9F2" }}
                thumbColor={prefs[category] ? COLORS.primary : "#F4F4F4"}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingBottom: 36 },
  markAll: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: "rgba(255,255,255,.16)" },
  markAllText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  filters: { gap: 8, paddingHorizontal: 16, paddingVertical: 14 },
  filter: { paddingHorizontal: 14, height: 34, borderRadius: 17, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, justifyContent: "center" },
  filterActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primaryInk },
  filterText: { color: COLORS.textDim, fontSize: 13, fontWeight: "700" },
  filterTextActive: { color: COLORS.white },
  status: { textAlign: "center", color: COLORS.textDim, marginVertical: 12 },
  error: { marginHorizontal: 16, marginVertical: 8, color: COLORS.danger, textAlign: "center" },
  section: { paddingHorizontal: 16, marginBottom: 12 },
  groupLabel: { color: COLORS.textDim, fontSize: 13, fontWeight: "800", marginBottom: 8 },
  notification: { flexDirection: "row", backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  notificationUnread: { borderColor: COLORS.primaryInk, backgroundColor: COLORS.softBg },
  iconWrap: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", marginRight: 12 },
  notificationBody: { flex: 1, paddingRight: 18 },
  titleRow: { flexDirection: "row", alignItems: "center" },
  notificationTitle: { flex: 1, color: COLORS.text, fontSize: 15, fontWeight: "800" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, marginLeft: 6 },
  notificationText: { color: COLORS.textDim, fontSize: 13, lineHeight: 19, marginTop: 4 },
  time: { color: COLORS.textFaint, fontSize: 11, marginTop: 7 },
  action: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  actionText: { color: COLORS.primaryInk, fontSize: 13, fontWeight: "800", marginRight: 2 },
  remove: { position: "absolute", top: 10, right: 10 },
  empty: { alignItems: "center", paddingVertical: 30, paddingHorizontal: 30 },
  emptyTitle: { color: COLORS.text, fontSize: 17, fontWeight: "800", marginTop: 8 },
  emptyText: { color: COLORS.textDim, textAlign: "center", marginTop: 4 },
  preferences: { marginHorizontal: 16, marginTop: 12, padding: 16, borderRadius: 18, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  preferencesTitle: { color: COLORS.text, fontSize: 17, fontWeight: "800", marginBottom: 4 },
  preferenceRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderTopWidth: 1, borderTopColor: COLORS.line },
  preferenceText: { flex: 1, paddingRight: 12 },
  preferenceLabel: { color: COLORS.text, fontSize: 14, fontWeight: "700" },
  preferenceDescription: { color: COLORS.textDim, fontSize: 12, marginTop: 2 },
}));
