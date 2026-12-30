import { statusColours, type Status } from "../lib/applications";

export default function StatusLabel({ status }: { status: Status }) {
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${statusColours[status]}`}>{status}</span>;
}
