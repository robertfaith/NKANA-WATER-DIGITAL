import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { COLORS } from "../../constants/colors";
import { DEMO_OTP } from "../../constants/serviceOptions";
import AppButton from "../common/AppButton";

interface Props {
  visible: boolean;
  phoneLabel: string;
  onVerify: (code: string) => Promise<void>;
  onCancel: () => void;
}

/** Simulated verification step shown before a phone number can be changed. */
export default function OtpModal({ visible, phoneLabel, onVerify, onCancel }: Props) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setCode("");
      setError(null);
      setBusy(false);
    }
  }, [visible]);

  const submit = async () => {
    if (code.length !== 6) return setError("Enter the 6-digit code.");
    try {
      setBusy(true);
      setError(null);
      await onVerify(code);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not verify the code.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.sheet}>
          <Text style={styles.title}>Verify your new number</Text>
          <Text style={styles.text}>
            Enter the 6-digit code sent to <Text style={styles.bold}>{phoneLabel}</Text>.
          </Text>
          <Text style={styles.demo}>Demonstration: use code {DEMO_OTP}. No SMS is sent.</Text>

          <TextInput
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="······"
            placeholderTextColor={COLORS.textFaint}
            style={[styles.input, !!error && styles.inputError]}
            textContentType="oneTimeCode"
            autoFocus
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <AppButton label="Verify and save" onPress={submit} loading={busy} />
            <AppButton label="Cancel" variant="outline" onPress={onCancel} disabled={busy} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,30,60,0.5)", justifyContent: "center", padding: 24 },
  sheet: { backgroundColor: COLORS.card, borderRadius: 24, padding: 20, gap: 10 },
  title: { color: COLORS.text, fontSize: 18, fontWeight: "800" },
  text: { color: COLORS.textDim, fontSize: 14, lineHeight: 20 },
  bold: { color: COLORS.text, fontWeight: "800" },
  demo: { color: COLORS.warning, fontSize: 12.5, fontWeight: "700" },
  input: {
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    textAlign: "center",
    fontSize: 26,
    letterSpacing: 10,
    fontWeight: "800",
    color: COLORS.text,
    paddingVertical: 12,
    marginTop: 4,
  },
  inputError: { borderColor: COLORS.danger },
  error: { color: COLORS.danger, fontSize: 13, fontWeight: "600" },
  actions: { gap: 10, marginTop: 6 },
});
