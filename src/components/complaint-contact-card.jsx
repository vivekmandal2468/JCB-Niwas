"use client";

function ContactIcon({ title }) {
  const lower = title.toLowerCase();

  if (lower.includes("wi-fi") || lower.includes("wifi") || lower.includes("internet")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M12 20h.01" />
        <path d="M2 8.82a15 15 0 0 1 20 0" />
        <path d="M5 12.859a10 10 0 0 1 14 0" />
        <path d="M8.5 16.429a5 5 0 0 1 7 0" />
      </svg>
    );
  }

  if (lower.includes("electric")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    );
  }

  if (lower.includes("water") || lower.includes("cooler")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />
      </svg>
    );
  }

  if (lower.includes("plumber") || lower.includes("plumb")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    );
  }

  if (lower.includes("emergency") || lower.includes("monkey")) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 shrink-0"
      >
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

/**
 * Flush Tailwind-grid tile matching StudentCouncil (icon + title + name only).
 * Full phone/shift details open in DirectoryDetailModal on click.
 */
export function ComplaintContactCard({
  contact,
  spanFull = false,
  tabIndex = 0,
  onSelect,
}) {
  return (
    <button
      type="button"
      tabIndex={tabIndex}
      onClick={() => onSelect?.(contact)}
      className={`group flex cursor-pointer flex-col items-center justify-center bg-white px-4 py-6 text-center transition-colors duration-200 hover:bg-[#F5F5F5] focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#161513] sm:px-6 sm:py-7 dark:bg-black dark:hover:bg-[#171717] dark:focus-visible:ring-white/40 ${
        spanFull ? "col-span-2" : ""
      }`}
    >
      <div className="inline-flex flex-col items-center gap-1.5 text-[#161513] transition-transform duration-200 group-hover:-translate-y-0.5 sm:flex-row sm:gap-2 dark:text-white">
        <span className="text-[#57544D] transition-colors duration-200 group-hover:text-[#161513] dark:text-[#A1A1A1] dark:group-hover:text-[#C084FC]">
          <ContactIcon title={contact.role_title} />
        </span>
        <span className="text-[13px] font-semibold leading-snug tracking-[-0.015em] sm:text-[15px]">
          {contact.role_title}
        </span>
      </div>

      <span className="mt-1.5 text-[12px] text-[#57544D] transition-colors duration-200 group-hover:text-[#161513] dark:text-[#A1A1A1] dark:group-hover:text-[#FAFAFA]">
        {contact.person_name}
      </span>
    </button>
  );
}
