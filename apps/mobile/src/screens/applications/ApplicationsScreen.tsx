import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import ApplicationCard from "../../components/applications/ApplicationCard";
import ApplicationForm, { KnownDetails } from "../../components/applications/ApplicationForm";
import AppButton from "../../components/common/AppButton";
import LoadingScreen from "../../components/common/LoadingScreen";
import Notice from "../../components/services/Notice";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import { themed } from "../../constants/theme";
import { ApiError } from "../../services/api";
import { ApplicationsApi, MyApplication } from "../../services/applicationsApi";

interface Props {
  api: ApplicationsApi;
  known: KnownDetails;
  onBack: () => void;
  /** Only for people without an account. */
  guest?: { onExpired: () => void; onSignOut: () => void };
}

/** Someone's own applications, and the form for a new one. */
export default function ApplicationsScreen({ api, known, onBack, guest }: Props) {
  const styles = useStyles();
  const [list, setList] = useState<MyApplication[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const onExpired = guest?.onExpired;

  const load = useCallback(async () => {
    try {
      setList(await api.list());
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401 && onExpired) return onExpired();
      setError(e instanceof Error ? e.message : "Your applications could not be loaded.");
    }
  }, [api, onExpired]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => void load(), 30_000);
      return () => clearInterval(timer);
    }, [load]),
  );

  const closeForm = () => {
    setApplying(false);
    void load();
  };
  if (applying) return <ApplicationForm api={api} known={known} onClose={() => setApplying(false)} onSent={closeForm} />;
  if (!list && !error) return <LoadingScreen />;

  return (
    <ServiceScreenLayout title="Water Application" subtitle="Apply, and follow what happens" onBack={onBack}>
      {error ? (
        <>
          <Notice tone="danger">{error}</Notice>
          <AppButton label="Try again" variant="outline" onPress={() => void load()} />
        </>
      ) : null}

      {list?.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.heading}>Apply for a water service</Text>
          <Text style={styles.text}>A new water or sewer connection, a reconnection, or a new place for your meter. Have these ready:</Text>
          <Text style={styles.text}>{"\u2022"} Your NRC{"\n"}{"\u2022"} Proof that you own or rent the property</Text>
          <Text style={styles.text}>A clear photo of each one is enough.</Text>
        </View>
      ) : null}
      {list ? <AppButton label={list.length === 0 ? "Start my application" : "New application"} variant={list.length === 0 ? "primary" : "outline"} onPress={() => setApplying(true)} /> : null}

      {list?.map((application) => <ApplicationCard key={application.id} application={application} api={api} onChanged={load} />)}

      {guest ? <AppButton label="Use another number" variant="outline" style={styles.quiet} onPress={guest.onSignOut} /> : null}
    </ServiceScreenLayout>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 18, padding: 18, gap: 10 },
  heading: { color: COLORS.text, fontSize: 18, fontWeight: "800" },
  text: { color: COLORS.text, fontSize: 14.5, lineHeight: 22 },
  quiet: { borderWidth: 0 },
}));
