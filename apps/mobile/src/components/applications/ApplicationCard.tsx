import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";
import { ApplicationsApi, MyApplication } from "../../services/applicationsApi";
import { PickedFile } from "../../types/services.types";
import { formatDate } from "../../utils/formatDate";
import { formatDateTime } from "../../utils/formatDateTime";
import AppButton from "../common/AppButton";
import DocumentsField from "./DocumentsField";

/** How far along the bar each status is. A declined application has no bar. */
const progress: Record<MyApplication["status"], number> = { Received: 1, "Being checked": 2, "Documents needed": 2, "Site visit": 3, Approved: 4, Completed: 5, Declined: 0 };

export default function ApplicationCard({ application: a, api, onChanged }: { application: MyApplication; api: ApplicationsApi; onChanged: () => Promise<void> }) {
  const styles = useStyles();
  const [docs, setDocs] = useState<PickedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | undefined>();
  const done = progress[a.status];
  const needed = a.status === "Documents needed";

  const send = async () => {
    if (docs.length === 0) return setProblem("Add the document first.");
    setBusy(true);
    setProblem(undefined);
    try {
      await api.addDocuments(a.id, docs);
      setDocs([]);
      await onChanged();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "The documents could not be sent. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.heading}>{a.type}</Text>
        <Text style={styles.dim}>{a.address}</Text>
        <Text style={styles.dim}>{a.reference}, sent {formatDate(a.submittedAt)}</Text>
      </View>

      {done > 0 ? (
        <View style={styles.steps} accessible accessibilityLabel={`Step ${done} of 5`}>
          {[1, 2, 3, 4, 5].map((step) => (
            <View key={step} style={[styles.step, step <= done && (needed ? styles.stepWaiting : done >= 4 ? styles.stepGood : styles.stepDone)]} />
          ))}
        </View>
      ) : null}
      <Text style={[styles.status, needed && styles.warning, a.status === "Declined" && styles.danger, done >= 4 && styles.green]}>
        {a.status === "Site visit" && a.visitDate ? `Site visit on ${formatDate(a.visitDate)}` : a.status}
      </Text>

      {needed ? (
        <View style={styles.ask}>
          <Text style={styles.text}>{a.updates[a.updates.length - 1]?.text}</Text>
          <DocumentsField
            label="Add the missing documents"
            files={docs}
            onChange={(files) => {
              setDocs(files);
              setProblem(undefined);
            }}
            error={problem}
          />
          <AppButton label="Send documents" loading={busy} onPress={() => void send()} />
        </View>
      ) : null}

      <View style={styles.updates}>
        {[...a.updates].reverse().map((update) => (
          <View key={update.id} style={styles.update}>
            <Text style={styles.text}>{update.text}</Text>
            <Text style={styles.small}>{formatDateTime(update.at)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, gap: 12 },
  heading: { color: COLORS.text, fontSize: 16.5, fontWeight: "800", marginBottom: 2 },
  text: { color: COLORS.text, fontSize: 14, lineHeight: 20 },
  dim: { color: COLORS.textDim, fontSize: 13, lineHeight: 19 },
  small: { color: COLORS.textDim, fontSize: 12 },
  status: { color: COLORS.text, fontSize: 14.5, fontWeight: "700" },
  warning: { color: COLORS.warningText },
  green: { color: COLORS.greenText },
  danger: { color: COLORS.danger },
  steps: { flexDirection: "row", gap: 6 },
  step: { flex: 1, height: 7, borderRadius: 4, backgroundColor: COLORS.track },
  stepDone: { backgroundColor: COLORS.primary },
  stepWaiting: { backgroundColor: COLORS.warning },
  stepGood: { backgroundColor: COLORS.green },
  ask: { backgroundColor: COLORS.warningBg, borderRadius: 14, padding: 14, gap: 12 },
  updates: { gap: 12 },
  update: { borderLeftWidth: 3, borderLeftColor: COLORS.border, paddingLeft: 12, gap: 2 },
}));
