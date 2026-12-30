import { useState } from "react";
import { Link } from "react-router-dom";
import { IoCallOutline, IoNavigateOutline } from "react-icons/io5";

import { PriorityBadge, StatusBadge } from "../../components/complaints/Badges";
import { card, primaryButton, secondaryButton } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { startWork, useComplaints } from "../../data/complaintsStore";
import { clockStart, useSlaTargets } from "../../data/slaStore";
import { useMyStaffId } from "../../hooks/useVisibleComplaints";
import { photoUrl } from "../../services/api";
import { directionsPath } from "../../utils/geo";
import { formatWaiting } from "../../utils/escalation";

import bannerImage from "../../assets/slide45.jfif";

/** Made for a phone in the field: what to do next, how to get there and who to call. */
export default function FieldJobs() {
  const me = useMyStaffId();
  const targets = useSlaTargets();
  const all = useComplaints();
  const [now] = useState(() => Date.now());
  const [busy, setBusy] = useState("");

  const timeLeft = (c: (typeof all)[number]) => clockStart(c) + targets[c.priority] * 3_600_000 - now;
  const jobs = all
    .filter((c) => me !== "" && c.assignedToId === me && c.status !== "Resolved" && !c.submission)
    .sort((a, b) => timeLeft(a) - timeLeft(b));

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <PageBanner title="My Jobs" subtitle={jobs.length === 0 ? "Nothing is waiting for you" : `${jobs.length} to do, most urgent first`} image={bannerImage} />
      {jobs.map((job) => {
        const left = timeLeft(job);
        const link = `/complaints/${job.id}`;
        const photo = job.photos.find((p) => p.stage === "REPORT");
        const started = job.status === "In Progress";
        return (
          <article key={job.id} className={`overflow-hidden ${card}`}>
            {photo && <img src={photoUrl(job.id, photo.id)} alt="Sent by the customer" loading="lazy" className="-mx-5 -mt-5 mb-5 h-44 w-[calc(100%+2.5rem)] max-w-none object-cover sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)]" />}
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={job.priority} />
              <StatusBadge status={job.status} />
              <span className={`ml-auto text-sm font-bold ${left < 0 ? "text-[#C0392B]" : "text-[#4F6270]"}`}>
                {left < 0 ? `Late by ${formatWaiting(-left).toLowerCase()}` : `${formatWaiting(left)} left`}
              </span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-[#102F46]">{job.subject}</h2>
            <p className="mt-1 text-sm leading-6 text-[#4F6270]">{job.description}</p>
            <p className="mt-2 text-sm font-semibold text-[#263F51]">{[job.landmark, job.branch].filter(Boolean).join(", ")}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {job.gps && (
                <Link to={directionsPath(job.gps, job.landmark ?? job.reference)} className={`gap-2 ${secondaryButton}`}>
                  <IoNavigateOutline size={18} aria-hidden="true" /> Directions
                </Link>
              )}
              {job.contactNumber && (
                <a href={`tel:${job.contactNumber}`} className={`gap-2 ${secondaryButton}`}>
                  <IoCallOutline size={18} aria-hidden="true" /> Call
                </a>
              )}
              {started ? (
                <Link to={link} state={{ from: "/my-jobs", label: "My Jobs" }} className={`col-span-2 ${primaryButton}`}>Finish this job</Link>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy !== ""}
                    className={primaryButton}
                    onClick={async () => {
                      setBusy(job.id);
                      await startWork(job.id);
                      setBusy("");
                    }}
                  >
                    Start work
                  </button>
                  <Link to={link} state={{ from: "/my-jobs", label: "My Jobs" }} className={secondaryButton}>Details</Link>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
