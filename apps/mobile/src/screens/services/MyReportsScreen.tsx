import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import AppButton from "../../components/common/AppButton";
import Notice from "../../components/services/Notice";
import ReportPhoto from "../../components/services/ReportPhoto";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import { themed, useColors } from "../../constants/theme";
import { answerRepair, getMyReports } from "../../services/myReports";
import { discardReport, sendWaiting, useOutbox } from "../../services/outbox";
import { MyReport } from "../../types/reports.types";
import { formatDateTime } from "../../utils/formatDateTime";

const STEPS = ["Received", "Assigned", "Being worked on", "Fixed"] as const;
const photoNames = { REPORT: "Your photo", BEFORE: "Before the repair", AFTER: "After the repair" };

export default function MyReportsScreen() {
  const styles = useStyles();
  const COLORS = useColors();
  const router = useRouter();
  const waiting = useOutbox();
  const [reports, setReports] = useState<MyReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(
    () =>
      getMyReports().then(
        (next) => {
          setReports(next);
          setError(null);
        },
        (e: unknown) => setError(e instanceof Error ? e.message : "Your reports could not be loaded."),
      ),
    [],
  );

  // Loads when the screen opens, and again whenever the customer comes back to it
  useFocusEffect(
    useCallback(() => {
      void sendWaiting().then(load);
    }, [load]),
  );

  // A waiting report was just sent in the background, so show it in the list
  const waitingCount = waiting.length;
  useEffect(() => {
    void load();
  }, [load, waitingCount]);

  const sendNow = async () => {
    setSending(true);
    await sendWaiting();
    await load();
    setSending(false);
  };

  return (
    <ServiceScreenLayout title="My Reports" subtitle="Follow what you reported" busyMessage={reports === null && !error ? "Loading your reports…" : null}>
      {error ? (
        <>
          <Notice tone="danger">{error}</Notice>
          <AppButton label="Try again" variant="outline" onPress={() => void load()} />
        </>
      ) : null}

      {waiting.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.heading}>Waiting to be sent</Text>
          <Text style={styles.dim}>These are safe on your phone. They are sent by themselves when you have a network.</Text>
          {waiting.map((draft) => (
            <View key={draft.key} style={styles.waiting}>
              <Ionicons name={draft.problem ? "alert-circle" : "cloud-upload-outline"} size={22} color={draft.problem ? COLORS.danger : COLORS.primaryInk} />
              <View style={styles.flex}>
                <Text style={styles.bold}>{draft.title}</Text>
                <Text style={[styles.dim, draft.problem ? styles.danger : null]}>{draft.problem ?? formatDateTime(draft.createdAt)}</Text>
              </View>
              {draft.problem ? (
                <TouchableOpacity hitSlop={10} accessibilityRole="button" onPress={() => void discardReport(draft.key)}>
                  <Text style={styles.link}>Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))}
          <AppButton label="Send now" variant="outline" loading={sending} onPress={sendNow} />
        </View>
      ) : null}

      {reports?.length === 0 && waiting.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.heading}>Nothing reported yet</Text>
          <Text style={styles.dim}>When you report a leak, a sewer problem or a complaint, you can follow it here.</Text>
          <AppButton label="Report a leak" onPress={() => router.push("/service/report-leak")} />
        </View>
      ) : null}

      {reports?.map((report) => (
        <ReportCard key={report.id} report={report} open={openId === report.id} onToggle={() => setOpenId(openId === report.id ? null : report.id)} onAnswered={load} />
      ))}
    </ServiceScreenLayout>
  );
}

function ReportCard({ report, open, onToggle, onAnswered }: { report: MyReport; open: boolean; onToggle: () => void; onAnswered: () => Promise<void> }) {
  const styles = useStyles();
  const COLORS = useColors();
  const [saying, setSaying] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const step = report.status === "Closed" ? STEPS.length - 1 : STEPS.indexOf(report.status);

  const answer = async (fixed: boolean) => {
    if (!fixed && comment.trim().length < 5) return setProblem("Tell us what is still wrong.");
    setBusy(true);
    setProblem(null);
    try {
      await answerRepair(report.id, fixed, comment.trim());
      setSaying(false);
      setComment("");
      await onAnswered();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Your answer could not be sent. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity activeOpacity={0.8} onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <View style={styles.row}>
          <Text style={[styles.heading, styles.flex]}>{report.subject}</Text>
          <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={COLORS.textDim} />
        </View>
        <Text style={styles.dim}>{report.reference}, {formatDateTime(report.submittedAt)}</Text>
      </TouchableOpacity>

      <View style={styles.steps} accessibilityLabel={`Status: ${report.status}`}>
        {STEPS.map((name, index) => (
          <View key={name} style={[styles.step, index <= step && (step === STEPS.length - 1 ? styles.stepFixed : styles.stepDone)]} />
        ))}
      </View>
      <Text style={[styles.bold, step === STEPS.length - 1 && styles.green]}>
        {report.status === "Closed" ? "Fixed, and you confirmed it" : report.status}
      </Text>

      {report.canConfirm ? (
        <View style={styles.ask}>
          <Text style={styles.heading}>Is it really fixed?</Text>
          {saying ? (
            <>
              <TextInput
                value={comment}
                onChangeText={(v) => {
                  setComment(v);
                  setProblem(null);
                }}
                placeholder="What is still wrong?"
                placeholderTextColor={COLORS.textFaint}
                accessibilityLabel="What is still wrong?"
                multiline
                maxLength={300}
                style={styles.input}
              />
              <AppButton label="Open my report again" loading={busy} onPress={() => void answer(false)} />
              <AppButton label="Go back" variant="outline" disabled={busy} onPress={() => setSaying(false)} />
            </>
          ) : (
            <>
              <AppButton label="Yes, it is fixed" variant="success" loading={busy} onPress={() => void answer(true)} />
              <AppButton label="No, there is still a problem" variant="outline" disabled={busy} onPress={() => setSaying(true)} />
            </>
          )}
          {problem ? <Text style={styles.danger}>{problem}</Text> : null}
        </View>
      ) : null}

      {open ? (
        <View style={styles.details}>
          <Text style={styles.text}>{report.description}</Text>
          {report.photos.length > 0 ? (
            <View style={styles.photos}>
              {report.photos.map((photo) => (
                <View key={photo.id} style={styles.photo}>
                  <ReportPhoto reportId={report.id} photoId={photo.id} label={photoNames[photo.stage]} />
                  <Text style={styles.small}>{photoNames[photo.stage]}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {[...report.updates].reverse().map((update) => (
            <View key={update.id} style={styles.update}>
              <Text style={styles.text}>{update.text}</Text>
              <Text style={styles.small}>{formatDateTime(update.at)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  heading: { color: COLORS.text, fontSize: 16.5, fontWeight: "800" },
  bold: { color: COLORS.text, fontSize: 14.5, fontWeight: "700" },
  text: { color: COLORS.text, fontSize: 14, lineHeight: 20 },
  dim: { color: COLORS.textDim, fontSize: 13, lineHeight: 19 },
  small: { color: COLORS.textDim, fontSize: 12 },
  green: { color: COLORS.greenText },
  danger: { color: COLORS.danger, fontSize: 13, fontWeight: "600" },
  link: { color: COLORS.primaryInk, fontSize: 14, fontWeight: "800" },
  waiting: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: COLORS.fieldBg, borderRadius: 12, padding: 12 },
  steps: { flexDirection: "row", gap: 6, marginTop: 2 },
  step: { flex: 1, height: 7, borderRadius: 4, backgroundColor: COLORS.track },
  stepDone: { backgroundColor: COLORS.primary },
  stepFixed: { backgroundColor: COLORS.green },
  ask: { backgroundColor: COLORS.successBg, borderRadius: 14, padding: 14, gap: 10 },
  input: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, minHeight: 84, padding: 12, fontSize: 14.5, color: COLORS.text, textAlignVertical: "top" },
  details: { borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 12, gap: 12 },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  photo: { gap: 4 },
  update: { borderLeftWidth: 3, borderLeftColor: COLORS.border, paddingLeft: 12, gap: 2 },
}));
