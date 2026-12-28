import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import AppButton from "../../components/common/AppButton";
import CheckboxRow from "../../components/services/CheckboxRow";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import SelectField from "../../components/services/SelectField";
import OwnerOnly from "../../components/services/OwnerOnly";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import SuccessView from "../../components/services/SuccessView";
import UploadBox from "../../components/services/UploadBox";
import { APPLICATION_TYPES } from "../../constants/serviceOptions";
import { useCustomerStore } from "../../services/customerStore";
import { submitApplication } from "../../services/customerApi";
import { PickedFile, SubmissionResult } from "../../types/services.types";
import { formatDateTime } from "../../utils/formatDateTime";
import { isValidEmail, isValidNrc, isValidPhone, normalizePhone } from "../../utils/validation";

const MAX_DOCS = 3;

type Errors = Partial<
  Record<"name" | "nrc" | "phone" | "email" | "address" | "type" | "documents" | "declaration", string>
>;

function WaterApplicationForm() {
  const router = useRouter();
  const { customer } = useCustomerStore();

  const [name, setName] = useState(customer.fullName);
  const [nrc, setNrc] = useState("");
  const [phone, setPhone] = useState(customer.phone);
  const [email, setEmail] = useState(customer.email);
  const [address, setAddress] = useState("");
  const [type, setType] = useState("");
  const [docs, setDocs] = useState<PickedFile[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);

  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }));

  const pickDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets[0]) return;
      const a = res.assets[0];
      setDocs((d) => [...d, { uri: a.uri, name: a.name, size: a.size ?? undefined, mimeType: a.mimeType ?? undefined }]);
      clear("documents");
    } catch {
      setErrors((e) => ({ ...e, documents: "The document could not be added. Try again." }));
    }
  };

  const validate = () => {
    const next: Errors = {};
    if (name.trim().length < 3) next.name = "Enter your full name as it appears on your NRC.";
    if (!isValidNrc(nrc)) next.nrc = "Enter your NRC in the format 123456/10/1.";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 9-digit mobile number.";
    if (!isValidEmail(email)) next.email = "Enter a valid email address.";
    if (address.trim().length < 8) next.address = "Enter the full property address.";
    if (!type) next.type = "Choose the application type.";
    if (docs.length === 0) next.documents = "Upload at least one supporting document (for example your NRC copy).";
    if (!agreed) next.declaration = "Please confirm that the information is correct.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate()) return;
    setBusy(true);
    try {
      setResult(
        await submitApplication({
          fullName: name.trim(),
          nrc: nrc.trim(),
          phone: normalizePhone(phone),
          email: email.trim(),
          propertyAddress: address.trim(),
          applicationType: type,
          documents: docs,
        }),
      );
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Your application could not be submitted. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ServiceScreenLayout title="Water Application" subtitle="Application received" onBack={() => router.replace("/services")}>
        <SuccessView
          title="Application submitted"
          message="Thank you. Nkana Water will review your documents and contact you about the next steps."
          referenceLabel="APPLICATION REFERENCE"
          reference={result.reference}
          rows={[
            { label: "Applicant", value: name.trim() },
            { label: "Application type", value: type },
            { label: "Property", value: address.trim() },
            { label: "Documents", value: `${docs.length} attached` },
            { label: "Submitted", value: formatDateTime(result.submittedAt) },
          ]}
          primaryLabel="Back to Services"
          onPrimary={() => router.replace("/services")}
        />
      </ServiceScreenLayout>
    );
  }

  return (
    <ServiceScreenLayout
      title="Water Application"
      subtitle="Apply for a water service"
      busyMessage={busy ? "Submitting your application…" : null}
    >
      {failure ? <Notice tone="danger">{failure}</Notice> : null}

      <SelectField
        label="Application type"
        value={type}
        options={APPLICATION_TYPES}
        placeholder="Select an application type"
        error={errors.type}
        onChange={(v) => {
          setType(v);
          clear("type");
        }}
      />

      <FormField
        label="Applicant full name"
        value={name}
        onChangeText={(v) => {
          setName(v);
          clear("name");
        }}
        autoCapitalize="words"
        error={errors.name}
      />

      <FormField
        label="NRC number"
        value={nrc}
        onChangeText={(v) => {
          setNrc(v.replace(/[^0-9/]/g, ""));
          clear("nrc");
        }}
        keyboardType="numbers-and-punctuation"
        placeholder="123456/10/1"
        maxLength={11}
        error={errors.nrc}
      />

      <FormField
        label="Phone number"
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

      <FormField
        label="Email address"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clear("email");
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.email}
      />

      <FormField
        label="Property address"
        value={address}
        onChangeText={(v) => {
          setAddress(v);
          clear("address");
        }}
        multiline
        placeholder="Plot number, street, area and town"
        maxLength={160}
        error={errors.address}
      />

      <UploadBox
        label="Supporting documents"
        addLabel="Upload a document"
        hint={`PDF or photo, up to ${MAX_DOCS} files (NRC copy, proof of ownership or lease)`}
        files={docs}
        maxFiles={MAX_DOCS}
        error={errors.documents}
        onAdd={pickDocument}
        onRemove={(i) => setDocs((d) => d.filter((_, idx) => idx !== i))}
      />

      <CheckboxRow
        checked={agreed}
        onToggle={() => {
          setAgreed((a) => !a);
          clear("declaration");
        }}
        label="I confirm that the information and documents I have provided are correct."
        error={errors.declaration}
      />

      <AppButton label="Submit application" onPress={submit} loading={busy} />
    </ServiceScreenLayout>
  );
}

export default function WaterApplicationScreen() {
  return (
    <OwnerOnly title="Water Application" action="apply for water services">
      <WaterApplicationForm />
    </OwnerOnly>
  );
}
