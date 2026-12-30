import { useState } from "react";
import { APPLICATION_TYPES } from "../../constants/serviceOptions";
import { ApplicationInput, ApplicationsApi, newKey } from "../../services/applicationsApi";
import { PickedFile, SubmissionResult } from "../../types/services.types";
import { formatDateTime } from "../../utils/formatDateTime";
import { isValidEmail, isValidNrc, isValidPhone, normalizePhone } from "../../utils/validation";
import AppButton from "../common/AppButton";
import CheckboxRow from "../services/CheckboxRow";
import FormField from "../services/FormField";
import Notice from "../services/Notice";
import SelectField from "../services/SelectField";
import ServiceScreenLayout from "../services/ServiceScreenLayout";
import SuccessView from "../services/SuccessView";
import DocumentsField from "./DocumentsField";

export interface KnownDetails {
  fullName: string;
  phone: string;
  email: string;
  /** The account of the signed-in customer. The server uses it by itself. */
  accountNumber?: string;
}

type Errors = Partial<Record<"name" | "nrc" | "phone" | "email" | "address" | "account" | "type" | "documents" | "declaration", string>>;

/** These are about a property that already has an account. */
const needsAccount = (type: string) => type === "Reconnection" || type === "Meter relocation or replacement";

export default function ApplicationForm({ api, known, onClose, onSent }: { api: ApplicationsApi; known: KnownDetails; onClose: () => void; onSent: () => void }) {
  const [type, setType] = useState("");
  const [name, setName] = useState(known.fullName);
  const [nrc, setNrc] = useState("");
  const [phone, setPhone] = useState(known.phone);
  const [email, setEmail] = useState(known.email);
  const [address, setAddress] = useState("");
  const [account, setAccount] = useState("");
  const [docs, setDocs] = useState<PickedFile[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [key] = useState(newKey);

  const clear = (field: keyof Errors) => {
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFailure(null);
  };
  const asksAccount = needsAccount(type) && !known.accountNumber;

  const validate = () => {
    const next: Errors = {};
    if (!type) next.type = "Choose what you are applying for.";
    if (name.trim().length < 3) next.name = "Enter your full name as it appears on your NRC.";
    if (!isValidNrc(nrc)) next.nrc = "Enter your NRC in the format 123456/10/1.";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 9-digit mobile number.";
    if (email.trim() && !isValidEmail(email)) next.email = "Enter a valid email address, or leave it empty.";
    if (address.trim().length < 8) next.address = "Enter the full property address.";
    if (asksAccount && account.trim().length < 3) next.account = "Enter the account number of the property.";
    if (docs.length === 0) next.documents = "Add at least one document, for example a photo of your NRC.";
    if (!agreed) next.declaration = "Please confirm that the information is correct.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate()) return setFailure("Some details are missing. Look for the red text.");
    setBusy(true);
    try {
      const input: ApplicationInput = {
        applicationType: type,
        fullName: name.trim(),
        nrc: nrc.trim(),
        phone: normalizePhone(phone),
        email: email.trim(),
        propertyAddress: address.trim(),
        accountNumber: asksAccount ? account.trim() : "",
        documents: docs,
      };
      setResult(await api.send(input, key));
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Your application could not be sent. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ServiceScreenLayout title="Water Application" subtitle="Application received" onBack={onSent}>
        <SuccessView
          title="Application sent"
          message="Nkana Water will check your documents. You can follow what happens in this app."
          referenceLabel="APPLICATION REFERENCE"
          reference={result.reference}
          rows={[
            { label: "Applicant", value: name.trim() },
            { label: "Application type", value: type },
            { label: "Property", value: address.trim() },
            { label: "Documents", value: `${docs.length} attached` },
            { label: "Sent", value: formatDateTime(result.submittedAt) },
          ]}
          primaryLabel="See my application"
          onPrimary={onSent}
        />
      </ServiceScreenLayout>
    );
  }

  return (
    <ServiceScreenLayout title="Water Application" subtitle="New application" onBack={onClose} busyMessage={busy ? "Sending your application…" : null}>
      <SelectField
        label="What are you applying for?"
        value={type}
        options={APPLICATION_TYPES}
        placeholder="Choose one"
        error={errors.type}
        onChange={(v) => {
          setType(v);
          clear("type");
        }}
      />
      {needsAccount(type) && known.accountNumber ? <FormField label="Account of the property" value={known.accountNumber} locked /> : null}
      {asksAccount ? (
        <FormField
          label="Account number of the property"
          value={account}
          onChangeText={(v) => {
            setAccount(v);
            clear("account");
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={40}
          hint="It is on any water bill for the property."
          error={errors.account}
        />
      ) : null}
      <FormField
        label="Full name"
        value={name}
        onChangeText={(v) => {
          setName(v);
          clear("name");
        }}
        autoCapitalize="words"
        maxLength={100}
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
        hint="We send news about your application here."
        error={errors.phone}
      />
      <FormField
        label="Email address (optional)"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clear("email");
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={254}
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
        maxLength={200}
        error={errors.address}
      />
      <DocumentsField
        label="Your NRC, and proof that you own or rent the property"
        files={docs}
        onChange={(files) => {
          setDocs(files);
          clear("documents");
        }}
        error={errors.documents}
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
      {failure ? <Notice tone="danger">{failure}</Notice> : null}
      <AppButton label="Send application" onPress={() => void submit()} loading={busy} />
    </ServiceScreenLayout>
  );
}
