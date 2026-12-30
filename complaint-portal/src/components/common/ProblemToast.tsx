import { useEffect } from "react";
import { IoAlertCircleOutline, IoCloseOutline } from "react-icons/io5";

import { problemStore } from "../../data/problemStore";

/** Says so when something could not be saved. */
function ProblemToast() {
  const problem = problemStore.use();

  useEffect(() => {
    if (!problem) return;
    const timer = window.setTimeout(() => problemStore.reset(), 9000);
    return () => window.clearTimeout(timer);
  }, [problem]);

  return (
    <div role="alert" className="pointer-events-none fixed inset-x-4 bottom-6 z-[1200] flex justify-center">
      {problem && (
        <p className="pointer-events-auto flex max-w-lg items-start gap-3 rounded-2xl bg-[#8E2A1E] px-5 py-4 text-sm font-medium text-white shadow-2xl">
          <IoAlertCircleOutline size={20} className="shrink-0" aria-hidden="true" />
          {problem.message}
          <button type="button" aria-label="Close" onClick={() => problemStore.reset()} className="rounded-full p-0.5 hover:bg-white/20">
            <IoCloseOutline size={18} />
          </button>
        </p>
      )}
    </div>
  );
}

export default ProblemToast;
