import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import AppHeader from "../components/common/AppHeader";
import ServiceCard from "../components/services/ServiceCard";
import { COLORS } from "../constants/colors";
import { customerStore, useCustomerStore } from "../services/customerStore";

const SERVICES = [
  { label: "Make Payment", icon: "card-outline", route: "/service/make-payment" },
  { label: "View Bills", icon: "document-text-outline", route: "/service/view-bills" },
  { label: "My Consumption", icon: "stats-chart-outline", route: "/service/consumption" },
  { label: "Submit Complaint", icon: "chatbubble-ellipses-outline", route: "/service/submit-complaint" },
  { label: "Report a Leak", icon: "water-outline", route: "/service/report-leak" },
  { label: "Update Profile", icon: "person-outline", route: "/service/update-profile" },
  { label: "Water Application", icon: "add-circle-outline", route: "/service/water-application" },
] as const;

export default function ServicesScreen() {
  const router = useRouter();
  const { customer } = useCustomerStore();
  const prepaid = customer.accountType === "prepaid";

  // Demonstration control: switch between prepaid and postpaid to show both flows.
  const toggleType = () => customerStore.setAccountType(prepaid ? "postpaid" : "prepaid");

  return (
    <View style={styles.flex}>
      <AppHeader
        title="Services"
        subtitle="What would you like to do?"
        right={
          <Pressable
            onPress={toggleType}
            accessibilityRole="button"
            accessibilityLabel={`Account type ${prepaid ? "prepaid" : "postpaid"}. Tap to switch (demo).`}
            style={({ pressed }) => [styles.pill, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="swap-horizontal" size={14} color={COLORS.white} />
            <Text style={styles.pillText}>{prepaid ? "Prepaid" : "Postpaid"}</Text>
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {SERVICES.map((s) => (
            <ServiceCard key={s.label} label={s.label} icon={s.icon} onPress={() => router.push(s.route)} />
          ))}
        </View>

        <Text style={styles.footnote}>Prototype with simulated data. Tap the account type pill to switch views.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingTop: 22, paddingBottom: 130 }, // space for the floating tab bar
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  pillText: { color: COLORS.white, fontSize: 12.5, fontWeight: "800" },
  footnote: { textAlign: "center", color: COLORS.textFaint, fontSize: 12, marginTop: 22 },
});
