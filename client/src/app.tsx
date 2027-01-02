import { useState, type FormEvent } from "react";
import type { ProfileResponse } from "../../src/services/profile-service.ts";
import { LookupQuota } from "./lookup-quota.tsx";
import { lookupProfile } from "./profile-api.ts";
import { ProfileView } from "./profile-view.tsx";
import { rememberRecentProfile, restoreRecentProfile } from "./recent-profile.ts";

type LookupState =
  | { status: "idle" | "loading" }
  | { status: "success"; response: ProfileResponse }
  | { status: "error"; message: string; invalidUrl: boolean };

export function App() {
  const [state, setState] = useState<LookupState>(() => {
    const response = restoreRecentProfile();
    return response ? { status: "success", response } : { status: "idle" };
  });
  const [url, setUrl] = useState(state.status === "success" ? state.response.data.profileUrl : "");
  const loading = state.status === "loading";
  const invalidUrl = state.status === "error" && state.invalidUrl;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setState({ status: "error", message: "Enter a LinkedIn profile URL.", invalidUrl: true });
      return;
    }

    setState({ status: "loading" });
    try {
      const result = await lookupProfile(trimmedUrl);
      if (result.ok) rememberRecentProfile(result.response);
      setState(result.ok
        ? { status: "success", response: result.response }
        : { status: "error", message: result.message, invalidUrl: result.invalidUrl });
    } catch {
      setState({
        status: "error",
        message: "Could not reach the lookup service. Check your connection and try again.",
        invalidUrl: false,
      });
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-8 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
        LinkedIn Profile Viewer
      </h1>

      <form
        className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        onSubmit={handleSubmit}
        noValidate
      >
        <label htmlFor="profile-url" className="block text-sm font-semibold text-slate-900">
          LinkedIn profile URL
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="profile-url"
            name="url"
            type="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://www.linkedin.com/in/example"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-base outline-none placeholder:text-slate-500 focus:border-blue-700 focus:ring-2 focus:ring-blue-200 disabled:bg-slate-50 aria-invalid:border-rose-600"
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              if (invalidUrl) setState({ status: "idle" });
            }}
            disabled={loading}
            aria-invalid={invalidUrl}
            aria-describedby={invalidUrl ? "lookup-error" : undefined}
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-blue-700 disabled:bg-blue-600"
            disabled={loading}
          >
            {loading ? "Looking up…" : "Look up profile"}
          </button>
        </div>
        <LookupQuota lookupInProgress={loading} />
        {state.status === "error" && (
          <p id="lookup-error" role="alert" className="mt-3 text-sm text-rose-800">
            {state.message}
          </p>
        )}
      </form>

      <p role="status" className="sr-only">
        {loading && "Looking up the profile."}
        {state.status === "success" && "Profile loaded."}
      </p>
      {state.status === "success" && <ProfileView response={state.response} />}
    </main>
  );
}
