import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import AppButton from "../common/AppButton";
import ServiceScreenLayout from "./ServiceScreenLayout";

/** Shown when a report was written without a network. */
export default function SavedForLater() {
  const styles = useStyles();
  const COLORS = useColors();
  const router = useRouter();
  return (
    <ServiceScreenLayout title="Saved on your phone" subtitle="Not sent yet" onBack={() => router.replace("/services")}>
      <View style={styles.wrap}>
        <Ionicons name="cloud-offline-outline" size={64} color={COLORS.primaryInk} />
        <Text style={styles.title}>We will send it when you have a network</Text>
        <Text style={styles.text}>
          Your report, photo and location are safe on this phone. Open the app again when your network is back, and it is
          sent by itself. If water is flooding homes or a road, please also call Nkana Water.
        </Text>
      </View>
      <AppButton label="See my reports" onPress={() => router.replace("/service/my-reports")} />
      <AppButton label="Back to Services" variant="outline" onPress={() => router.replace("/services")} />
    </ServiceScreenLayout>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { alignItems: "center", gap: 12, paddingVertical: 20 },
  title: { color: COLORS.text, fontSize: 21, fontWeight: "800", textAlign: "center" },
  text: { color: COLORS.textDim, fontSize: 14.5, lineHeight: 21, textAlign: "center" },
}));
