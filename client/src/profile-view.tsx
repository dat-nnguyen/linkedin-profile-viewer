import { useState, type ReactNode } from "react";
import type { DateRange } from "../../src/profile.schema.ts";
import type { ProfileResponse } from "../../src/services/profile-service.ts";

function formatDateRange(dateRange?: DateRange) {
  const { start, end } = dateRange ?? {};
  if (start && end) return `${start} – ${end}`;
  if (start) return `From ${start}`;
  if (end) return `Until ${end}`;
  return undefined;
}

function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-slate-200 px-5 py-6 sm:px-8">
      <h3 className="mb-3 text-lg font-semibold text-slate-950">{title}</h3>
      {children}
    </section>
  );
}

interface ProfileEntry {
  primary: string | null;
  secondary: string | null;
  dates?: string;
  employmentType?: string;
  description?: string;
}

function ProfileEntries({ entries }: { entries: ProfileEntry[] | null }) {
  if (entries === null) return <p className="text-sm text-slate-600">The source did not provide this information.</p>;
  if (entries.length === 0) return <p className="text-sm text-slate-600">No entries listed.</p>;

  return (
    <ul className="divide-y divide-slate-100">
      {entries.map(({ primary, secondary, dates, employmentType, description }, index) => (
        <li key={index} className="py-3 first:pt-0 last:pb-0">
          <p className="font-medium text-slate-900">{primary ?? secondary}</p>
          {primary && secondary && <p className="mt-0.5 text-sm text-slate-600">{secondary}</p>}
          {(employmentType || dates) && (
            <p className="mt-1 text-sm text-slate-600">{[employmentType, dates].filter(Boolean).join(" · ")}</p>
          )}
          {description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{description}</p>}
        </li>
      ))}
    </ul>
  );
}

export function ProfileView({ response }: { response: ProfileResponse }) {
  const { data, metadata } = response;
  const [photoFailed, setPhotoFailed] = useState(false);
  const initials = data.fullName.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

  return (
    <article aria-labelledby="profile-name" className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm [overflow-wrap:anywhere]">
      <header className="flex items-start gap-4 px-5 py-6 sm:gap-6 sm:px-8 sm:py-8">
        {data.photoUrl && !photoFailed ? (
          <img
            src={data.photoUrl}
            alt=""
            className="size-16 shrink-0 rounded-2xl bg-blue-50 object-cover sm:size-20"
            onError={() => setPhotoFailed(true)}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div role="img" aria-label="Profile photo unavailable" className="grid size-16 shrink-0 place-items-center rounded-2xl bg-blue-50 text-lg font-semibold text-blue-800 sm:size-20">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <h2 id="profile-name" className="text-2xl font-semibold tracking-tight sm:text-3xl">{data.fullName}</h2>
          <p className="mt-1 text-slate-700">{data.headline ?? "Headline unavailable"}</p>
          {metadata.completeness === "partial" && (
            <p className="mt-2 text-sm text-slate-600">Some profile details are unavailable.</p>
          )}
        </div>
      </header>
      <ProfileSection title="Experience">
        <ProfileEntries entries={data.experience?.map((entry) => ({
          primary: entry.title,
          secondary: entry.company,
          dates: formatDateRange(entry.dateRange),
          employmentType: entry.employmentType,
          description: entry.description,
        })) ?? null} />
      </ProfileSection>
      <ProfileSection title="Education">
        <ProfileEntries entries={data.education?.map((entry) => ({
          primary: entry.school,
          secondary: entry.degree,
          dates: formatDateRange(entry.dateRange),
        })) ?? null} />
      </ProfileSection>
      <ProfileSection title="Skills">
        {data.skills === null ? (
          <p className="text-sm text-slate-600">The source did not provide skills.</p>
        ) : data.skills.length === 0 ? (
          <p className="text-sm text-slate-600">No skills listed.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {data.skills.map((skill, index) => (
              <li key={index} className="max-w-full rounded-lg border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-900">
                {skill}
              </li>
            ))}
          </ul>
        )}
      </ProfileSection>
    </article>
  );
}
