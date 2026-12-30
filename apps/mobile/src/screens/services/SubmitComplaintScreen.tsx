import { useRouter } from "expo-router";
import { useState } from "react";
import AppButton from "../../components/common/AppButton";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import PhotoField from "../../components/services/PhotoField";
import SelectField from "../../components/services/SelectField";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import SavedForLater from "../../components/services/SavedForLater";
import SuccessView from "../../components/services/SuccessView";
import { COMPLAINT_CATEGORIES } from "../../constants/serviceOptions";
import { useCustomerStore } from "../../services/customerStore";
import { submitComplaint } from "../../services/customerApi";
import { PickedFile, SubmissionResult } from "../../types/services.types";
import { formatDateTime } from "../../utils/formatDateTime";
import { isValidPhone, normalizePhone } from "../../utils/validation";

type Errors = Partial<Record<"category" | "subject" | "description" | "account" | "phone", string>>;

export default function SubmitComplaintScreen() {
  const router = useRouter();
  const { customer } = useCustomerStore();

  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState(customer.phone);
  const [photo, setPhoto] = useState<PickedFile | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [savedForLater, setSavedForLater] = useState(false);

  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }));

  const validate = () => {
    const next: Errors = {};
    if (!category) next.category = "Choose a complaint category.";
    if (subject.trim().length < 5) next.subject = "Enter a short subject (at least 5 characters).";
    if (description.trim().length < 20) next.description = "Describe the problem in at least 20 characters.";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 9-digit mobile number.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate()) return;
    setBusy(true);
    try {
      const answer = await submitComplaint({
        category,
        subject: subject.trim(),
        description: description.trim(),
        contactNumber: normalizePhone(phone),
        photo: photo ?? undefined,
      });
      if (answer.sent) setResult(answer.result);
      else setSavedForLater(true);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Your complaint could not be submitted. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (savedForLater) return <SavedForLater />;

  if (result) {
    return (
      <ServiceScreenLayout title="Submit Complaint" subtitle="Complaint received" onBack={() => router.replace("/services")}>
        <SuccessView
          title="Complaint submitted"
          message="Thank you. Nkana Water staff will review your complaint and contact you."
          referenceLabel="COMPLAINT REFERENCE"
          reference={result.reference}
          rows={[
            { label: "Category", value: category },
            { label: "Subject", value: subject.trim() },
            { label: "Account", value: customer.accountNumber },
            { label: "Photo attached", value: photo ? "Yes" : "No" },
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
      title="Submit Complaint"
      subtitle="Tell us what went wrong"
      busyMessage={busy ? "Submitting your complaint…" : null}
    >
      {failure ? <Notice tone="danger">{failure}</Notice> : null}

      <SelectField
        label="Complaint category"
        value={category}
        options={COMPLAINT_CATEGORIES}
        placeholder="Select a category"
        error={errors.category}
        onChange={(v) => {
          setCategory(v);
          clear("category");
        }}
      />

      <FormField
        label="Subject"
        value={subject}
        onChangeText={(v) => {
          setSubject(v);
          clear("subject");
        }}
        placeholder="e.g. No water since Monday"
        maxLength={80}
        error={errors.subject}
      />

      <FormField
        label="Description"
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          clear("description");
        }}
        placeholder="Describe the problem: what happened, where and when."
        multiline
        maxLength={600}
        error={errors.description}
        hint={`${description.length}/600`}
      />

      <FormField label="Account number" value={customer.accountNumber} locked />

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
        label="Photo (optional)"
        addLabel="Add a photo"
        hint="Add one if it helps explain the problem"
        fallbackName="complaint-photo.jpg"
        photo={photo}
        onChange={setPhoto}
      />

      <AppButton label="Submit complaint" onPress={submit} loading={busy} />
    </ServiceScreenLayout>
  );
}
