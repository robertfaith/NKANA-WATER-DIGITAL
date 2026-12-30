import { Link } from "react-router-dom";

import { photoUrl } from "../../services/api";
import type { Complaint, ComplaintPhoto } from "../../types/complaints";
import { directionsPath } from "../../utils/geo";
import { card, secondaryButton } from "../common/styles";

const names: Record<ComplaintPhoto["stage"], string> = {
  REPORT: "Customer's photo",
  BEFORE: "Before the repair",
  AFTER: "After the repair",
};

/** Where the problem is, and every picture of it. Hidden when there is neither. */
function PhotosPanel({ complaint }: { complaint: Complaint }) {
  const { photos, gps, landmark, duplicates, materials } = complaint;
  const pictures = [
    ...photos.map((photo) => ({ ...photo, owner: complaint.id, label: names[photo.stage] })),
    ...duplicates.flatMap((report) =>
      report.photos.map((photo) => ({ ...photo, owner: report.id, label: `From ${report.reference}` }))
    ),
  ];
  if (pictures.length === 0 && !gps) return null;

  return (
    <section className={card}>
      <h2 className="text-base font-semibold text-[#102F46]">Place and photos</h2>
      {gps && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#4F6270]">
            <span className="font-semibold text-[#102F46]">{landmark}</span>
            <br />
            {gps.latitude.toFixed(6)}, {gps.longitude.toFixed(6)}, accurate to {Math.round(gps.accuracyMetres)} m
          </p>
          <Link to={directionsPath(gps, landmark ?? complaint.reference)} className={secondaryButton}>
            Get directions
          </Link>
        </div>
      )}
      {pictures.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {pictures.map((photo) => (
            <li key={photo.id}>
              <a href={photoUrl(photo.owner, photo.id)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-[#159BB4]">
                <img src={photoUrl(photo.owner, photo.id)} alt={photo.label} loading="lazy" className="aspect-[4/3] w-full bg-[#EDF4FA] object-cover" />
              </a>
              <p className="mt-1.5 text-xs font-medium text-[#5F6F7B]">{photo.label}</p>
            </li>
          ))}
        </ul>
      )}
      {materials && <p className="mt-4 text-sm text-[#4F6270]"><strong>Materials used:</strong> {materials}</p>}
    </section>
  );
}

export default PhotosPanel;
