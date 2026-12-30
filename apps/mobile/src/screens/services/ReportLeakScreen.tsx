import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import AppButton from "../../components/common/AppButton";
import FormField from "../../components/services/FormField";
import LocationField from "../../components/services/LocationField";
import Notice from "../../components/services/Notice";
import PhotoField from "../../components/services/PhotoField";
import SelectField from "../../components/services/SelectField";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import SavedForLater from "../../components/services/SavedForLater";
import SuccessView from "../../components/services/SuccessView";
import { LEAK_TYPES } from "../../constants/serviceOptions";
import { useCustomerStore } from "../../services/customerStore";
import { submitLeakReport } from "../../services/customerApi";
import { GpsFix, PickedFile, SubmissionResult } from "../../types/services.types";
import { formatAccuracy } from "../../utils/formatAccuracy";
import { formatDateTime } from "../../utils/formatDateTime";
import { isValidPhone, normalizePhone } from "../../utils/validation";

type Errors = Partial<Record<"leakType" | "location" | "description" | "phone" | "gps" | "photo", string>>;

export default function ReportLeakScreen() {
  const router = useRouter();
  const { customer } = useCustomerStore();

  const [leakType, setLeakType] = useState("");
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
    if (!leakType) next.leakType = "Choose the type of leak.";
    if (location.trim().length < 5) next.location = "Describe where the leak is (street, landmark or plot).";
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
      const answer = await submitLeakReport({
        leakType,
        location: location.trim(),
        description: description.trim(),
        contactNumber: normalizePhone(phone),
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
      <ServiceScreenLayout title="Report a Leak" subtitle="Report received" onBack={() => router.replace("/services")}>
        <SuccessView
          title="Leak report submitted"
          message="Thank you for reporting. A technician will be assigned to check the leak."
          referenceLabel="REPORT REFERENCE"
          reference={result.reference}
          rows={[
            { label: "Leak type", value: leakType },
            { label: "Location", value: location.trim() },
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
      title="Report a Leak"
      subtitle="Help us find and fix leaks"
      busyMessage={busy ? "Submitting your report…" : null}
    >
      {failure ? <Notice tone="danger">{failure}</Notice> : null}

      <SelectField
        label="Leak type"
        value={leakType}
        options={LEAK_TYPES}
        placeholder="Select the type of leak"
        error={errors.leakType}
        onChange={(v) => {
          setLeakType(v);
          clear("leakType");
        }}
      />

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
        placeholder="How big is the leak? Is water flowing onto the road?"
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
        label="Photo of the leak"
        addLabel="Add a photo of the leak"
        hint="Take a photo or choose one from your gallery"
        fallbackName="leak-photo.jpg"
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
