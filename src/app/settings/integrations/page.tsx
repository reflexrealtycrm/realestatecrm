"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Check, Copy, Plug, Search } from "lucide-react";
import { useLeadsStore } from "@/components/LeadsProvider";
import { Topbar } from "@/components/Topbar";
import { ManagersOnly, SettingsTabs } from "../SettingsTabs";

const MAGICBRICKS_PATH = "/api/integrations/magicbricks";
const noSubscribe = () => () => {};

/** The address and header MagicBricks needs to push leads into this CRM. */
function MagicBricksEndpointCard() {
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const url = `${origin}${MAGICBRICKS_PATH}`;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the address is still visible to copy by hand.
    }
  }

  return (
    <section className="rounded-lg border border-[#e5e7eb] bg-white p-4" aria-labelledby="mb-endpoint-title">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-red-50 text-[11px] font-bold text-red-700">MB</span>
        <div>
          <h3 id="mb-endpoint-title" className="text-[13.5px] font-semibold text-zinc-900">MagicBricks lead endpoint</h3>
          <p className="text-[11px] text-zinc-500">Give these details to MagicBricks so new enquiries arrive as leads automatically.</p>
        </div>
      </div>
      <dl className="mt-3 grid gap-2 text-[12px] sm:grid-cols-[110px_1fr]">
        <dt className="text-zinc-500">URL</dt>
        <dd className="flex min-w-0 items-center gap-2">
          <code className="truncate rounded bg-zinc-50 px-1.5 py-0.5 text-zinc-800">{url}</code>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-100" aria-label="Copy endpoint URL">
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </dd>
        <dt className="text-zinc-500">Method</dt>
        <dd className="text-zinc-800">POST, JSON body (same fields as the Leadrat format)</dd>
        <dt className="text-zinc-500">Header</dt>
        <dd className="text-zinc-800"><code>API-Key</code>: the value of <code>MAGICBRICKS_API_KEY</code> in your server settings</dd>
        <dt className="text-zinc-500">Replies</dt>
        <dd className="text-zinc-800">200 OK saved · 400 Bad Request wrong data · 401 wrong key</dd>
      </dl>
    </section>
  );
}

export default function IntegrationsPage() {
  const { isManager } = useLeadsStore();
  if (!isManager) {
    return (
      <div className="flex flex-1 flex-col">
        <Topbar title="Integrations" breadcrumb="Settings /" />
        <SettingsTabs />
        <ManagersOnly />
      </div>
    );
  }
  return <IntegrationsContent />;
}

function IntegrationsContent() {
  const { integrations, toggleIntegration } = useLeadsStore();
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return integrations.filter((item) => {
      if (tab === "mine" && !item.installed) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [integrations, tab, search]);

  const installedCount = integrations.filter((i) => i.installed).length;

  return (
    <div className="flex flex-1 flex-col">
      <Topbar title="Integrations" breadcrumb="Settings /" />
      <SettingsTabs />

      <div className="mx-auto w-full max-w-6xl space-y-5 p-4 lg:p-6">
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight text-zinc-900">
            Integrations
          </h2>
          <p className="mt-0.5 text-[12.5px] text-zinc-500">
            Connect, configure, and manage third-party property portals, telephony, and WhatsApp services to extend your workspace functionality.
          </p>
        </div>

        <MagicBricksEndpointCard />

        {/* Tabs matching Image 2 */}
        <div className="flex items-center gap-6 border-b border-[#e5e7eb]">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`border-b-2 pb-2.5 text-[12.5px] font-medium transition-colors ${
              tab === "all"
                ? "border-[#6d28d9] text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-800"
            }`}
          >
            All Integrations ({integrations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("mine")}
            className={`flex items-center gap-1.5 border-b-2 pb-2.5 text-[12.5px] font-medium transition-colors ${
              tab === "mine"
                ? "border-[#6d28d9] text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-800"
            }`}
          >
            <Plug className="size-3.5" />
            My Integrations ({installedCount})
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-xs">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search integrations"
            className="w-full rounded-md border border-[#e5e7eb] bg-white py-1.5 pl-3 pr-8 text-[12.5px] text-zinc-900 placeholder:text-zinc-400 focus:border-[#6d28d9] focus:outline-none"
          />
          <Search className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
        </div>

        {/* Grid matching Image 2 */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-[#e5e7eb] bg-white p-4 transition-shadow hover:shadow-sm"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`grid size-8 shrink-0 place-items-center rounded-md text-[11px] font-bold ${item.badgeColor}`}
                  >
                    {item.shortCode}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-[13.5px] font-semibold text-zinc-900">
                      {item.name}
                    </h3>
                    <p className="truncate text-[11px] text-zinc-400">
                      {item.category}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[11.5px] leading-relaxed text-zinc-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 flex justify-end border-t border-zinc-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => toggleIntegration(item.id)}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    item.installed
                      ? "bg-emerald-50 text-emerald-700 hover:bg-rose-50 hover:text-rose-700"
                      : "text-[#6d28d9] hover:bg-[#f5f3ff]"
                  }`}
                >
                  {item.installed ? (
                    <>
                      <Check className="size-3.5" />
                      Installed
                    </>
                  ) : (
                    "Install"
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
