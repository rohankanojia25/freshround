"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  MessageSquareText,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  EMAIL_TONES,
  STARTUP_STAGES,
  WORK_MODES,
  type CandidatePreferences,
  type ExtractedProfile,
} from "@/lib/schemas/onboarding";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readJson(res: Response): Promise<Record<string, any>> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    const timedOut = res.status === 504 || /TIMEOUT/i.test(text);
    return {
      error: timedOut
        ? "That took too long. Try again, or paste your experience as text."
        : `Server error (${res.status}). Please try again in a minute.`,
    };
  }
}

type InputMode = "upload" | "linkedin" | "freeform";

const TOTAL_STEPS = 9;

const STAGE_LABELS: Record<(typeof STARTUP_STAGES)[number], string> = {
  "pre-seed": "Pre-seed",
  seed: "Seed",
  "series-a": "Series A",
  "series-b": "Series B",
};

const MODE_LABELS: Record<(typeof WORK_MODES)[number], string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

function splitList(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function OnboardingFlow({
  initialProfile,
  initialPreferences,
}: {
  initialProfile?: ExtractedProfile | null;
  initialPreferences?: Partial<CandidatePreferences> | null;
}) {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState(0);
  const [inputMode, setInputMode] = useState<InputMode>("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [rawText, setRawText] = useState("");
  const [resumeStoragePath, setResumeStoragePath] = useState<string | null>(null);

  const [profile, setProfile] = useState<ExtractedProfile>(
    initialProfile ?? {
      headline: "",
      years_experience: 0,
      roles: [],
      skills: [],
      industries: [],
      notable_wins: [],
      education: "",
      location: "",
    }
  );

  // Editable text buffers for comma/line separated profile fields
  const [rolesText, setRolesText] = useState((initialProfile?.roles ?? []).join(", "));
  const [skillsText, setSkillsText] = useState((initialProfile?.skills ?? []).join(", "));
  const [industriesText, setIndustriesText] = useState(
    (initialProfile?.industries ?? []).join(", ")
  );
  const [winsText, setWinsText] = useState(
    (initialProfile?.notable_wins ?? []).join("\n")
  );

  // Preferences state
  const [targetRolesText, setTargetRolesText] = useState(
    (initialPreferences?.target_roles ?? initialProfile?.roles ?? []).join(", ")
  );
  const [startupStages, setStartupStages] = useState<(typeof STARTUP_STAGES)[number][]>(
    initialPreferences?.startup_stages?.length
      ? initialPreferences.startup_stages
      : ["pre-seed", "seed"]
  );
  const [workModes, setWorkModes] = useState<(typeof WORK_MODES)[number][]>(
    initialPreferences?.work_modes?.length ? initialPreferences.work_modes : ["remote"]
  );
  const [citiesText, setCitiesText] = useState(
    (initialPreferences?.preferred_cities ?? []).join(", ")
  );
  const [industriesIncludeText, setIndustriesIncludeText] = useState(
    (initialPreferences?.industries_include ?? []).join(", ")
  );
  const [industriesAvoidText, setIndustriesAvoidText] = useState(
    (initialPreferences?.industries_avoid ?? []).join(", ")
  );
  const [workAuth, setWorkAuth] = useState(initialPreferences?.work_authorization ?? "");
  const [salaryFloor, setSalaryFloor] = useState(initialPreferences?.salary_floor ?? "");
  const [emailTone, setEmailTone] = useState<(typeof EMAIL_TONES)[number]>(
    initialPreferences?.email_tone ?? "casual"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function goToStep(next: number) {
    setError(null);
    setStep(next);
    window.requestAnimationFrame(() => {
      headingRef.current?.focus();
    });
  }

  async function handleExtractSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const formData = new FormData();
    if (inputMode === "upload") {
      if (!selectedFile) {
        setError("Choose a PDF or DOCX resume to upload.");
        return;
      }
      formData.append("file", selectedFile);
    } else {
      if (pastedText.trim().length < 20) {
        setError("Please share at least a couple of sentences about your background.");
        return;
      }
      formData.append("text", pastedText.trim());
    }

    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/extract", {
        method: "POST",
        body: formData,
      });
      const data = await readJson(res);
      if (!res.ok) {
        setError(data.error || "Could not extract profile.");
        return;
      }

      const extracted = data.profile as ExtractedProfile;
      setRawText(data.rawText || "");
      setResumeStoragePath(data.resumeStoragePath ?? null);
      setProfile(extracted);
      setRolesText(extracted.roles.join(", "));
      setSkillsText(extracted.skills.join(", "));
      setIndustriesText(extracted.industries.join(", "));
      setWinsText(extracted.notable_wins.join("\n"));
      if (!targetRolesText.trim() && extracted.roles.length > 0) {
        setTargetRolesText(extracted.roles.slice(0, 3).join(", "));
      }
      goToStep(1);
    } catch {
      setError("Network error while extracting your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleConfirmProfile(event: FormEvent) {
    event.preventDefault();
    if (!profile.headline.trim()) {
      setError("Please add a short headline.");
      return;
    }

    const updatedProfile: ExtractedProfile = {
      ...profile,
      headline: profile.headline.trim(),
      years_experience: Number(profile.years_experience) || 0,
      roles: splitList(rolesText),
      skills: splitList(skillsText),
      industries: splitList(industriesText),
      notable_wins: winsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      education: profile.education.trim(),
      location: profile.location.trim(),
    };

    setProfile(updatedProfile);
    if (!targetRolesText.trim() && updatedProfile.roles.length > 0) {
      setTargetRolesText(updatedProfile.roles.slice(0, 3).join(", "));
    }
    goToStep(2);
  }

  function toggleStage(stage: (typeof STARTUP_STAGES)[number]) {
    setStartupStages((prev) =>
      prev.includes(stage) ? prev.filter((s) => s !== stage) : [...prev, stage]
    );
  }

  function toggleWorkMode(mode: (typeof WORK_MODES)[number]) {
    setWorkModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  }

  async function handleSaveAll(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const targetRoles = splitList(targetRolesText);
    if (targetRoles.length === 0) {
      setError("Add at least one target role.");
      return;
    }

    const preferences: CandidatePreferences = {
      target_roles: targetRoles,
      startup_stages: startupStages.length ? startupStages : ["seed"],
      work_modes: workModes.length ? workModes : ["remote"],
      preferred_cities: splitList(citiesText),
      industries_include: splitList(industriesIncludeText),
      industries_avoid: splitList(industriesAvoidText),
      work_authorization: workAuth.trim(),
      salary_floor: salaryFloor.trim(),
      email_tone: emailTone,
    };

    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          rawText,
          resumeStoragePath,
          profile,
          preferences,
        }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        setError(data.error || "Could not save onboarding.");
        return;
      }

      router.push("/app/matches");
      router.refresh();
    } catch {
      setError("Network error while saving. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      {/* Progress dots */}
      <nav aria-label="Onboarding progress" className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
            const current = idx === step;
            const done = idx < step;
            return (
              <span
                key={idx}
                aria-current={current ? "step" : undefined}
                className={`h-2 rounded-full transition-all ${
                  current
                    ? "w-6 bg-[var(--primary)]"
                    : done
                      ? "w-2 bg-[var(--primary)]/60"
                      : "w-2 bg-[var(--border)]"
                }`}
              />
            );
          })}
        </div>
        <span className="text-xs font-medium text-[var(--muted)]">
          Step {step + 1} of {TOTAL_STEPS}
        </span>
      </nav>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-[20px] border border-[var(--sunrise)] bg-[var(--sunrise)]/15 p-3.5 text-sm text-[var(--text)]"
        >
          {error}
        </div>
      )}

      {/* Step 0: Upload or paste background */}
      {step === 0 && (
        <form
          onSubmit={handleExtractSubmit}
          className="space-y-5 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              Freshround Assistant
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-1 font-heading text-3xl text-[var(--text)] focus:outline-none"
            >
              Tell me about your background
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              We never scrape LinkedIn. Upload your resume or paste your experience below.
            </p>
          </div>

          <div role="tablist" aria-label="Background input method" className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "upload", label: "Upload PDF/DOCX", icon: Upload },
                { id: "linkedin", label: "Paste text", icon: FileText },
                { id: "freeform", label: "Describe", icon: MessageSquareText },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = inputMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setError(null);
                    setInputMode(id);
                  }}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[20px] border px-2 py-2 text-xs font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-sm ${
                    active
                      ? "border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {inputMode === "upload" ? (
            <div className="space-y-2">
              <label
                htmlFor="resume-file"
                className="block text-sm font-medium text-[var(--text)]"
              >
                Upload your resume (PDF or DOCX, max 5 MB)
              </label>
              <label
                htmlFor="resume-file"
                className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--bg)] p-4 text-center hover:border-[var(--primary)]"
              >
                <Upload className="h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
                <span className="text-sm font-medium text-[var(--text)]">
                  {selectedFile ? selectedFile.name : "Tap to choose PDF or DOCX"}
                </span>
                <span className="text-xs text-[var(--muted)]">
                  Stored privately in your encrypted bucket
                </span>
                <input
                  id="resume-file"
                  name="file"
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor="background-text"
                className="block text-sm font-medium text-[var(--text)]"
              >
                {inputMode === "linkedin"
                  ? "Paste your LinkedIn About + Experience text"
                  : "Just tell me about yourself"}
              </label>
              <textarea
                id="background-text"
                name="text"
                rows={7}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={
                  inputMode === "linkedin"
                    ? "Paste your About summary, past roles, projects, and metrics..."
                    : "Example: I'm a final-year CS grad who built two React + Postgres apps and interned at a seed fintech startup..."
                }
                className="w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-3.5 text-base text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 py-3 text-base font-medium text-[var(--primary-foreground)] transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reading your background...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Extract my profile
              </>
            )}
          </button>
        </form>
      )}

      {/* Step 1: Editable extracted profile cards */}
      {step === 1 && (
        <form
          onSubmit={handleConfirmProfile}
          className="space-y-4 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
        >
          <div>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-3xl text-[var(--text)] focus:outline-none"
            >
              Confirm your profile
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Edit anything that looks off before we set your startup preferences.
            </p>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <label htmlFor="prof-headline" className="block text-sm font-medium">
                Headline
              </label>
              <input
                id="prof-headline"
                type="text"
                required
                value={profile.headline}
                onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-years" className="block text-sm font-medium">
                  Years experience
                </label>
                <input
                  id="prof-years"
                  type="number"
                  min={0}
                  max={60}
                  value={profile.years_experience}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      years_experience: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)]"
                />
              </div>

              <div>
                <label htmlFor="prof-location" className="block text-sm font-medium">
                  Location
                </label>
                <input
                  id="prof-location"
                  type="text"
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <label htmlFor="prof-roles" className="block text-sm font-medium">
                Roles (comma-separated)
              </label>
              <input
                id="prof-roles"
                type="text"
                value={rolesText}
                onChange={(e) => setRolesText(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)]"
              />
            </div>

            <div>
              <label htmlFor="prof-skills" className="block text-sm font-medium">
                Skills (comma-separated)
              </label>
              <textarea
                id="prof-skills"
                rows={2}
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="mt-1 w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-3 text-base text-[var(--text)]"
              />
            </div>

            <div>
              <label htmlFor="prof-industries" className="block text-sm font-medium">
                Industries (comma-separated)
              </label>
              <input
                id="prof-industries"
                type="text"
                value={industriesText}
                onChange={(e) => setIndustriesText(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)]"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div>
              <label htmlFor="prof-wins" className="block text-sm font-medium">
                Notable wins (one per line)
              </label>
              <textarea
                id="prof-wins"
                rows={3}
                value={winsText}
                onChange={(e) => setWinsText(e.target.value)}
                className="mt-1 w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-3 text-base text-[var(--text)]"
              />
            </div>

            <div>
              <label htmlFor="prof-education" className="block text-sm font-medium">
                Education
              </label>
              <input
                id="prof-education"
                type="text"
                value={profile.education}
                onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-base text-[var(--text)]"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => goToStep(0)}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-base font-medium text-[var(--text)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 text-base font-medium text-[var(--primary-foreground)]"
            >
              Looks good
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Target roles */}
      {step === 2 && (
        <StepCard
          headingRef={headingRef}
          question="What roles are you targeting?"
          helper="Comma-separated — e.g. Founding Engineer, Product Manager, Growth."
          onBack={() => goToStep(1)}
          onNext={() => {
            if (splitList(targetRolesText).length === 0) {
              setError("Enter at least one target role.");
              return;
            }
            goToStep(3);
          }}
        >
          <label htmlFor="pref-roles" className="sr-only">
            Target roles
          </label>
          <input
            id="pref-roles"
            type="text"
            value={targetRolesText}
            onChange={(e) => setTargetRolesText(e.target.value)}
            placeholder="Founding Engineer, Full-Stack Engineer"
            className="min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)]"
          />
        </StepCard>
      )}

      {/* Step 3: Startup stages */}
      {step === 3 && (
        <StepCard
          headingRef={headingRef}
          question="Which startup stages fit you best?"
          helper="Select one or more."
          onBack={() => goToStep(2)}
          onNext={() => {
            if (startupStages.length === 0) {
              setError("Pick at least one startup stage.");
              return;
            }
            goToStep(4);
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            {STARTUP_STAGES.map((stage) => {
              const selected = startupStages.includes(stage);
              return (
                <button
                  key={stage}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleStage(stage)}
                  className={`flex min-h-[48px] items-center justify-between rounded-[20px] border px-4 text-sm font-medium ${
                    selected
                      ? "border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                  }`}
                >
                  <span>{STAGE_LABELS[stage]}</span>
                  {selected && (
                    <Check className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </StepCard>
      )}

      {/* Step 4: Work mode + cities */}
      {step === 4 && (
        <StepCard
          headingRef={headingRef}
          question="Where do you want to work?"
          helper="Choose your work modes and optional preferred cities."
          onBack={() => goToStep(3)}
          onNext={() => {
            if (workModes.length === 0) {
              setError("Pick at least one work mode.");
              return;
            }
            goToStep(5);
          }}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {WORK_MODES.map((mode) => {
                const selected = workModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleWorkMode(mode)}
                    className={`flex min-h-[48px] items-center justify-center rounded-[20px] border px-3 text-sm font-medium ${
                      selected
                        ? "border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                    }`}
                  >
                    {MODE_LABELS[mode]}
                  </button>
                );
              })}
            </div>

            <div>
              <label htmlFor="pref-cities" className="block text-sm font-medium">
                Preferred cities (optional)
              </label>
              <input
                id="pref-cities"
                type="text"
                value={citiesText}
                onChange={(e) => setCitiesText(e.target.value)}
                placeholder="Bengaluru, San Francisco, New York, London"
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)]"
              />
            </div>
          </div>
        </StepCard>
      )}

      {/* Step 5: Industries include / avoid */}
      {step === 5 && (
        <StepCard
          headingRef={headingRef}
          question="Any industries to focus on or avoid?"
          helper="Optional — leave blank if you're open to anything."
          onBack={() => goToStep(4)}
          onNext={() => goToStep(6)}
        >
          <div className="space-y-4">
            <div>
              <label htmlFor="pref-ind-inc" className="block text-sm font-medium">
                Industries to include
              </label>
              <input
                id="pref-ind-inc"
                type="text"
                value={industriesIncludeText}
                onChange={(e) => setIndustriesIncludeText(e.target.value)}
                placeholder="AI dev tools, Fintech, Climate, Healthcare"
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)]"
              />
            </div>

            <div>
              <label htmlFor="pref-ind-avoid" className="block text-sm font-medium">
                Industries to avoid
              </label>
              <input
                id="pref-ind-avoid"
                type="text"
                value={industriesAvoidText}
                onChange={(e) => setIndustriesAvoidText(e.target.value)}
                placeholder="Crypto, Gambling, Defense"
                className="mt-1 min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)]"
              />
            </div>
          </div>
        </StepCard>
      )}

      {/* Step 6: Work authorization */}
      {step === 6 && (
        <StepCard
          headingRef={headingRef}
          question="Work authorization context?"
          helper="Optional. Used only to mention your status accurately where relevant — never with promises."
          onBack={() => goToStep(5)}
          onNext={() => goToStep(7)}
        >
          <label htmlFor="pref-work-auth" className="sr-only">
            Work authorization
          </label>
          <input
            id="pref-work-auth"
            type="text"
            value={workAuth}
            onChange={(e) => setWorkAuth(e.target.value)}
            placeholder="e.g. F-1 OPT, US Citizen, Indian citizen open to remote"
            className="min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)]"
          />
        </StepCard>
      )}

      {/* Step 7: Salary floor */}
      {step === 7 && (
        <StepCard
          headingRef={headingRef}
          question="Minimum compensation floor?"
          helper="Optional — helps frame expectations when you want it."
          onBack={() => goToStep(6)}
          onNext={() => goToStep(8)}
        >
          <label htmlFor="pref-salary" className="sr-only">
            Salary floor
          </label>
          <input
            id="pref-salary"
            type="text"
            value={salaryFloor}
            onChange={(e) => setSalaryFloor(e.target.value)}
            placeholder="e.g. ₹24 LPA or $120k"
            className="min-h-[48px] w-full rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-3.5 text-base text-[var(--text)]"
          />
        </StepCard>
      )}

      {/* Step 8: Email tone & save */}
      {step === 8 && (
        <form
          onSubmit={handleSaveAll}
          className="space-y-5 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
        >
          <div>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="font-heading text-3xl text-[var(--text)] focus:outline-none"
            >
              Pick your outreach tone
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              You can still tweak any draft with &ldquo;Make shorter&rdquo; or
              &ldquo;More casual&rdquo; before sending.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {EMAIL_TONES.map((tone) => {
              const selected = emailTone === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setEmailTone(tone)}
                  className={`flex min-h-[56px] flex-col items-start justify-center rounded-[20px] border p-3.5 text-left ${
                    selected
                      ? "border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                  }`}
                >
                  <span className="text-sm font-medium capitalize text-[var(--text)]">
                    {tone}
                  </span>
                  <span className="text-xs text-[var(--muted)]">
                    {tone === "casual"
                      ? "Direct, warm, founder-to-builder"
                      : "Polished, structured, crisp"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => goToStep(7)}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-base font-medium text-[var(--text)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 text-base font-medium text-[var(--primary-foreground)] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                <>
                  Finish setup
                  <Check className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function StepCard({
  headingRef,
  question,
  helper,
  onBack,
  onNext,
  children,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  question: string;
  helper: string;
  onBack: () => void;
  onNext: () => void;
  children: React.ReactNode;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
      className="space-y-5 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-3xl text-[var(--text)] focus:outline-none"
        >
          {question}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{helper}</p>
      </div>

      {children}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[20px] border border-[var(--border)] bg-[var(--bg)] px-4 text-base font-medium text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
        <button
          type="submit"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[20px] bg-[var(--primary)] px-5 text-base font-medium text-[var(--primary-foreground)]"
        >
          Continue
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
