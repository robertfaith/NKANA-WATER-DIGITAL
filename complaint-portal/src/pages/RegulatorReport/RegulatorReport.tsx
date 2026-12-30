import { useMemo, useState } from "react";

import { card, headRow, primaryButton, secondaryButton } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { useAuth } from "../../context/AuthContext";
import { staffById } from "../../data/complaintsData";
import { useSlaTargets } from "../../data/slaStore";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { downloadCsv } from "../../utils/exportCsv";
import { formatDate } from "../../utils/formatDate";
import { buildRegulatorReport, lastMonths, type ReportRow } from "../../utils/regulatorReport";
import { formatDuration, priorities } from "../../utils/reportStats";

import bannerImage from "../../assets/slide45.jfif";

const HOUR = 3_600_000;
const average = (row: ReportRow) => (row.averageHours === null ? "None" : formatDuration(row.averageHours * HOUR));
const columns = ["Received", "Resolved", "On time", "Late", "Average time"];
const cells = (row: ReportRow) => [row.received, row.resolved, row.onTime, row.late, average(row)];

function Table({ title, first, rows, total }: { title: string; first: string; rows: ReportRow[]; total: ReportRow }) {
  return (
    <section className="overflow-x-auto rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <h2 className="px-5 py-4 text-lg font-semibold text-[#102F46]">{title}</h2>
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead>
          <tr className={headRow}>
            <th scope="col" className="px-5 py-3">{first}</th>
            {columns.map((name) => <th key={name} scope="col" className="px-5 py-3 text-right">{name}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF2F5] text-[#4F6270]">
          {[...rows, total].map((row, index) => (
            <tr key={row.name} className={index === rows.length ? "font-bold text-[#102F46]" : ""}>
              <th scope="row" className="px-5 py-3 font-semibold text-[#102F46]">{row.name}</th>
              {cells(row).map((value, i) => <td key={columns[i]} className="px-5 py-3 text-right">{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** One month, ready to print or export for the regulator. */
export default function RegulatorReport() {
  const { user } = useAuth();
  const complaints = useVisibleComplaints();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());
  const months = useMemo(() => lastMonths(new Date(now)), [now]);
  const [month, setMonth] = useState(months[0].value);
  const label = months.find((item) => item.value === month)?.label ?? month;
  const report = useMemo(() => buildRegulatorReport(complaints, month, targets, now), [complaints, month, targets, now]);
  const { total } = report;
  const scope = user?.userRole === "BRANCH_MANAGER" ? user.branch : undefined;

  const lateRow = (c: (typeof report.late)[number]) => [
    c.reference, formatDate(c.receivedAt), c.branch, c.subject, c.status, staffById(c.assignedToId)?.name ?? "Unassigned",
    c.delays?.at(-1) ? `${c.delays.at(-1)!.category}: ${c.delays.at(-1)!.explanation}` : "No reason given",
  ];
  const lateColumns = ["Reference", "Received", "Branch", "Problem", "Status", "Assigned to", "Reason"];

  const exportCsv = () =>
    downloadCsv(`nkana-regulator-report-${month}.csv`, [
      ["Nkana Water complaint report", label, scope ?? "All branches"],
      [],
      ["Category", ...columns],
      ...[...report.byCategory, total].map((row) => [row.name, ...cells(row).map(String)]),
      [],
      ["Branch", ...columns],
      ...report.byBranch.map((row) => [row.name, ...cells(row).map(String)]),
      [],
      ["Main reason for late complaints", "Complaints"],
      ...report.reasons.map(([name, n]) => [name, String(n)]),
      [],
      lateColumns,
      ...report.late.map(lateRow),
    ]);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="print:hidden">
        <PageBanner title="Regulator Report" subtitle="One month of complaints, ready to print or send to NWASCO" image={bannerImage} />
      </div>
      <h1 className="hidden text-2xl font-extrabold text-[#102F46] print:block">
        Nkana Water complaint report, {label}{scope && `, ${scope}`}
      </h1>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm print:hidden">
        <label className="flex items-center gap-2 text-sm font-medium text-[#4F6270]">
          Month
          <select value={month} onChange={(event) => setMonth(event.target.value)} className="h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-semibold text-[#102F46]">
            {months.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <div className="ml-auto flex flex-wrap gap-3">
          <button type="button" className={secondaryButton} onClick={exportCsv}>Export for Excel</button>
          <button type="button" className={primaryButton} onClick={() => window.print()}>Print or save as PDF</button>
        </div>
      </div>

      <section className={card}>
        <p className="font-display text-xl font-bold leading-snug text-[#102F46] sm:text-2xl">
          {total.received === 0
            ? `No complaints were received in ${label}.`
            : `${total.received} received in ${label}. ${total.resolved} resolved, ${total.onTime} of them within the target time. ${total.late} ${total.late === 1 ? "was" : "were"} late.`}
        </p>
        <dl className="mt-6 grid gap-x-8 gap-y-5 text-sm sm:grid-cols-3">
          {[
            ["Average time to resolve", average(total)],
            ["Repairs confirmed by customers", `${report.confirmed} of ${report.jobsResolved}`],
            ["Opened again by customers", String(report.reopened)],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="text-[#5F6F7B]">{name}</dt>
              <dd className="font-display mt-1 text-2xl font-extrabold text-[#102F46]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Table title="By type of complaint" first="Category" rows={report.byCategory} total={total} />
      {!scope && <Table title="By branch" first="Branch" rows={report.byBranch} total={total} />}

      {report.late.length > 0 && (
        <>
          <section className={card}>
            <h2 className="text-lg font-semibold text-[#102F46]">Why complaints were late</h2>
            <ul className="mt-3 divide-y divide-[#EEF2F5] text-sm">
              {report.reasons.map(([name, n]) => (
                <li key={name} className="flex justify-between gap-4 py-3 text-[#4F6270]">
                  {name}<strong className="text-[#102F46]">{n}</strong>
                </li>
              ))}
            </ul>
          </section>
          <section className="overflow-x-auto rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
            <h2 className="px-5 py-4 text-lg font-semibold text-[#102F46]">Late complaints</h2>
            <table className="w-full min-w-[900px] text-left text-sm print:min-w-0">
              <thead>
                <tr className={headRow}>{lateColumns.map((name) => <th key={name} scope="col" className="px-5 py-3">{name}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F5] align-top text-[#4F6270]">
                {report.late.map((c) => (
                  <tr key={c.id}>{lateRow(c).map((value, i) => <td key={lateColumns[i]} className="px-5 py-3">{value}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      <p className="text-xs leading-5 text-[#5F6F7B]">
        Target times: {priorities.map((p) => `${p} ${targets[p]} hours`).join(", ")}. Reports that were joined because they are the
        same problem are each counted. Check that these targets match the company's agreement with NWASCO before sending this.
      </p>
    </div>
  );
}
