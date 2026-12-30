import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import AppHeader from "../components/common/AppHeader";
import ServiceCard from "../components/services/ServiceCard";
import { themed } from "../constants/theme";

const SERVICES = [
  { label: "Make Payment", icon: "card-outline", route: "/service/make-payment" },
  { label: "View Bills", icon: "document-text-outline", route: "/service/view-bills" },
  { label: "My Consumption", icon: "bar-chart-outline", route: "/service/consumption" },
  { label: "My Reports", icon: "list-outline", route: "/service/my-reports" },
  { label: "Submit Complaint", icon: "chatbubble-ellipses-outline", route: "/service/submit-complaint" },
  { label: "Report a Leak", icon: "water-outline", route: "/service/report-leak" },
  { label: "Report Sewer Problem", icon: "warning-outline", route: "/service/report-sewer" },
  { label: "Update Profile", icon: "person-outline", route: "/service/update-profile" },
  { label: "Water Application", icon: "add-circle-outline", route: "/service/water-application" },
] as const;

export default function ServicesScreen() {
  const styles = useStyles();
  const router = useRouter();

  return (
    <View style={styles.flex}>
      <AppHeader title="Services" subtitle="What would you like to do?" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {SERVICES.map((s) => (
            <ServiceCard key={s.label} label={s.label} icon={s.icon} onPress={() => router.push(s.route)} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingTop: 22, paddingBottom: 130 }, // space for the floating tab bar
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 14 },
}));
