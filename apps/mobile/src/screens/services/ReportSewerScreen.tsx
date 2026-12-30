import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/common/AppButton";
import FormField from "../../components/services/FormField";
import LocationField from "../../components/services/LocationField";
import Notice from "../../components/services/Notice";
import PhotoField from "../../components/services/PhotoField";
import SelectField from "../../components/services/SelectField";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import SavedForLater from "../../components/services/SavedForLater";
import SuccessView from "../../components/services/SuccessView";
import { themed, useColors } from "../../constants/theme";
import { SEWER_PROBLEM_TYPES } from "../../constants/serviceOptions";
import { submitSewerReport } from "../../services/customerApi";
import { useCustomerStore } from "../../services/customerStore";
import { GpsFix, PickedFile, SubmissionResult } from "../../types/services.types";
import { formatAccuracy } from "../../utils/formatAccuracy";
import { formatDateTime } from "../../utils/formatDateTime";
import { isValidPhone, normalizePhone } from "../../utils/validation";

type Errors = Partial<Record<"problemType" | "overflowing" | "location" | "description" | "phone" | "gps" | "photo", string>>;

export default function ReportSewerScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { customer } = useCustomerStore();

  const [problemType, setProblemType] = useState("");
  const [overflowing, setOverflowing] = useState<boolean | null>(null);
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState(customer.phone);
  const [gps, setGps] = useState<GpsFix | null>(null);
  const [photo, setPhoto] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [savedForLater, setSavedForLater] = useState(false);

  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }));

  const onGps = useCallback((fix: GpsFix | null) => {
    setGps(fix);
    setErrors((e) => ({ ...e, gps: undefined }));
  }, []);

  const validate = () => {
    const next: Errors = {};
    if (!problemType) next.problemType = "Choose the type of sewer problem.";
    if (overflowing === null) next.overflowing = "Tell us whether sewage is overflowing now.";
    if (location.trim().length < 5) next.location = "Describe where the problem is (street, landmark or plot).";
    if (description.trim().length < 10) next.description = "Add a short description (at least 10 characters).";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 9-digit mobile number.";
    if (!gps) next.gps = "We need your exact location before you can submit.";
    if (!photo) next.photo = "Add a photo so the crew knows what to expect.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate() || !gps || !photo) return;
    setBusy(true);
    try {
      const answer = await submitSewerReport({
        problemType,
        location: location.trim(),
        description: description.trim(),
        contactNumber: normalizePhone(phone),
        overflowing: overflowing === true,
        gps,
        photo,
      });
      if (answer.sent) setResult(answer.result);
      else setSavedForLater(true);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Your report could not be submitted. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (savedForLater) return <SavedForLater />;

  if (result) {
    return (
      <ServiceScreenLayout title="Report Sewer Problem" subtitle="Report received" onBack={() => router.replace("/services")}>
        <SuccessView
          title="Sewer report submitted"
          message="Thank you for reporting. A crew will be assigned to check the problem."
          referenceLabel="REPORT REFERENCE"
          reference={result.reference}
          rows={[
            { label: "Problem", value: problemType },
            { label: "Location", value: location.trim() },
            { label: "Sewage overflowing", value: overflowing ? "Yes" : "No" },
            ...(gps ? [{ label: "GPS", value: formatAccuracy(gps.accuracyMetres) }] : []),
            { label: "Photo attached", value: "Yes" },
            { label: "Submitted", value: formatDateTime(result.submittedAt) },
          ]}
          primaryLabel="Follow my report"
          onPrimary={() => router.replace("/service/my-reports")}
          secondaryLabel="Back to Services"
          onSecondary={() => router.replace("/services")}
        />
      </ServiceScreenLayout>
    );
  }

  return (
    <ServiceScreenLayout
      title="Report Sewer Problem"
      subtitle="Blockages, overflows and broken sewers"
      busyMessage={busy ? "Submitting your report…" : null}
    >
      {failure ? <Notice tone="danger">{failure}</Notice> : null}

      <SelectField
        label="Type of problem"
        value={problemType}
        options={SEWER_PROBLEM_TYPES}
        placeholder="Select the type of problem"
        error={errors.problemType}
        onChange={(v) => {
          setProblemType(v);
          clear("problemType");
        }}
      />

      {/* Urgency */}
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Is sewage overflowing right now?</Text>
        <View style={styles.choices}>
          <Choice
            label="Yes, overflowing"
            selected={overflowing === true}
            danger
            onPress={() => {
              setOverflowing(true);
              clear("overflowing");
            }}
          />
          <Choice
            label="No"
            selected={overflowing === false}
            onPress={() => {
              setOverflowing(false);
              clear("overflowing");
            }}
          />
        </View>
        {errors.overflowing ? <Text style={styles.error}>{errors.overflowing}</Text> : null}
      </View>

      {overflowing === true ? (
        <Notice tone="warning">
          Keep children and animals away from sewage and do not walk through it. If anyone is unwell or in danger, get help
          straight away.
        </Notice>
      ) : null}

      <LocationField value={gps} onChange={onGps} error={errors.gps} />

      <FormField
        label="Street or landmark"
        value={location}
        onChangeText={(v) => {
          setLocation(v);
          clear("location");
        }}
        placeholder="Street, area or nearby landmark"
        maxLength={120}
        error={errors.location}
      />

      <FormField
        label="Description"
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          clear("description");
        }}
        placeholder="What is happening? How long has it been going on?"
        multiline
        maxLength={500}
        error={errors.description}
      />

      <FormField
        label="Contact number"
        prefix="+260"
        value={phone}
        onChangeText={(v) => {
          setPhone(v.replace(/[^0-9+ ]/g, ""));
          clear("phone");
        }}
        keyboardType="phone-pad"
        maxLength={13}
        error={errors.phone}
      />

      <PhotoField
        label="Photo of the problem"
        addLabel="Add a photo of the problem"
        hint="Stay at a safe distance when taking the photo"
        fallbackName="sewer-photo.jpg"
        photo={photo}
        onChange={(next) => {
          setPhoto(next);
          clear("photo");
        }}
        error={errors.photo}
      />

      <AppButton label="Submit report" onPress={submit} loading={busy} />
    </ServiceScreenLayout>
  );
}

function Choice({
  label,
  selected,
  danger,
  onPress,
}: {
  label: string;
  selected: boolean;
  danger?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const COLORS = useColors();
  const accent = danger ? COLORS.danger : COLORS.primaryInk;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.choice, selected && { borderColor: accent, backgroundColor: danger ? COLORS.dangerBg : COLORS.infoBg }]}
    >
      <Text style={[styles.choiceText, selected && { color: accent }]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  label: { color: COLORS.text, fontSize: 13.5, fontWeight: "700" },
  choices: { flexDirection: "row", gap: 10 },
  choice: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  choiceText: { color: COLORS.textDim, fontSize: 14.5, fontWeight: "800" },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
}));
