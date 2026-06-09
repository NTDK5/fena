import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, updateSettings } from "@/api/admin";
import { runWeeklyChampionJob } from "@/api/spots";
import { extractErrorMessage } from "@/api/client";
import { Topbar } from "@/components/shell/Topbar";
import { PageHead } from "@/components/shell/PageHead";
import { CardSkeleton, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/Toast";
import type { PlatformConfig } from "@/types";
import "./settings.css";

const SECTIONS = [
  { id: "discovery", label: "Discovery" },
  { id: "champion", label: "Champion job" },
  { id: "media", label: "Media limits" },
  { id: "auth", label: "Auth & session" },
  { id: "flags", label: "Feature flags" },
  { id: "brand", label: "Brand assets" },
  { id: "maint", label: "Maintenance" },
];

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return <button type="button" className={`toggle ${on ? "on" : ""}`} onClick={onClick} aria-pressed={on} />;
}

export function SettingsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("discovery");
  const [config, setConfig] = useState<PlatformConfig | null>(null);
  const [dirty, setDirty] = useState(false);

  const settingsQ = useQuery({ queryKey: ["settings"], queryFn: getSettings });

  useEffect(() => {
    if (settingsQ.data) setConfig(settingsQ.data.config);
  }, [settingsQ.data]);

  const saveMut = useMutation({
    mutationFn: (c: PlatformConfig) => updateSettings(c),
    onSuccess: () => {
      toast("Configuration saved");
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  const jobMut = useMutation({
    mutationFn: runWeeklyChampionJob,
    onSuccess: () => toast("Champion job queued — see Curation"),
    onError: (e) => toast(extractErrorMessage(e), "danger"),
  });

  // Scroll-spy via IntersectionObserver on the single scroll container.
  useEffect(() => {
    if (!config) return;
    const root = scrollRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { root, rootMargin: "-10% 0px -70% 0px", threshold: 0 }
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [config]);

  function scrollTo(id: string) {
    const el = document.getElementById(id);
    const root = scrollRef.current;
    if (el && root) {
      const top = el.offsetTop - 12;
      root.scrollTo({ top, behavior: "smooth" });
    }
  }

  function patch(updater: (c: PlatformConfig) => PlatformConfig) {
    setConfig((c) => (c ? updater(c) : c));
    setDirty(true);
  }

  return (
    <>
      <Topbar crumbs={[{ label: "Platform" }, { label: "Settings", bold: true }]} showSearch={false}>
        {dirty && (
          <span className="pill warn">
            <span className="dot" /> Unsaved changes
          </span>
        )}
        <button className="btn primary sm" disabled={!dirty || saveMut.isPending} onClick={() => config && saveMut.mutate(config)}>
          {saveMut.isPending ? "Saving…" : "Save changes"}
        </button>
      </Topbar>

      {/* Single scroll container — the layout fix */}
      <div className="main-scroll" ref={scrollRef}>
        <div className="content">
          <PageHead
            title="Platform configuration"
            sub="Operational knobs for discovery, curation jobs, media, auth, and brand. Changes apply platform-wide."
          />

          {settingsQ.isError ? (
            <ErrorState error={settingsQ.error} onRetry={() => settingsQ.refetch()} />
          ) : !config ? (
            <CardSkeleton rows={5} />
          ) : (
            <div className="set-grid">
              <nav className="set-nav">
                {SECTIONS.map((s) => (
                  <button key={s.id} className={active === s.id ? "active" : ""} onClick={() => scrollTo(s.id)}>
                    {s.label}
                  </button>
                ))}
              </nav>

              <div>
                {/* Discovery */}
                <div className="card pad set-section" id="discovery">
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Discovery defaults</h3>
                  <p className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>
                    How Home ranks and surfaces spots before personalization.
                  </p>
                  <div className="set-field">
                    <div className="lab">
                      <b>Default radius</b>
                      <span>Search radius when a user hasn’t set a location.</span>
                    </div>
                    <div className="ctrl">
                      <div className="range-wrap">
                        <input
                          type="range"
                          min={1}
                          max={25}
                          value={config.discovery.defaultRadiusKm}
                          onChange={(e) =>
                            patch((c) => ({ ...c, discovery: { ...c.discovery, defaultRadiusKm: +e.target.value } }))
                          }
                        />
                        <span className="rv">{config.discovery.defaultRadiusKm} km</span>
                      </div>
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Ranking weighting</b>
                      <span>Balance freshness against proven popularity.</span>
                    </div>
                    <div className="ctrl">
                      <div className="seg">
                        {(["freshness", "balanced", "popularity"] as const).map((w) => (
                          <button
                            key={w}
                            className={config.discovery.rankingWeighting === w ? "active" : ""}
                            onClick={() => patch((c) => ({ ...c, discovery: { ...c.discovery, rankingWeighting: w } }))}
                            style={{ textTransform: "capitalize" }}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Champion on Home</b>
                      <span>Pin the weekly champion to the top of Home.</span>
                    </div>
                    <div className="ctrl">
                      <Toggle
                        on={config.discovery.pinChampionOnHome}
                        onClick={() => patch((c) => ({ ...c, discovery: { ...c.discovery, pinChampionOnHome: !c.discovery.pinChampionOnHome } }))}
                      />
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Min rating to surface</b>
                      <span>Hide spots below this average until they earn more reviews.</span>
                    </div>
                    <div className="ctrl">
                      <select
                        className="input"
                        value={config.discovery.minRatingToSurface}
                        onChange={(e) => patch((c) => ({ ...c, discovery: { ...c.discovery, minRatingToSurface: +e.target.value } }))}
                      >
                        <option value={3.0}>3.0 ★</option>
                        <option value={3.5}>3.5 ★</option>
                        <option value={4.0}>4.0 ★</option>
                        <option value={0}>No minimum</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Champion */}
                <div className="card pad set-section" id="champion">
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Champion rotation job</h3>
                  <p className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>Automated weekly champion selection.</p>
                  <div className="set-field">
                    <div className="lab">
                      <b>Rotation schedule</b>
                      <span>When the new champion goes live.</span>
                    </div>
                    <div className="ctrl row" style={{ gap: 10 }}>
                      <select
                        className="input"
                        style={{ maxWidth: 150 }}
                        value={config.champion.rotationDay}
                        onChange={(e) => patch((c) => ({ ...c, champion: { ...c.champion, rotationDay: e.target.value } }))}
                      >
                        {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((d) => (
                          <option key={d} value={d} style={{ textTransform: "capitalize" }}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        className="input"
                        style={{ maxWidth: 110 }}
                        type="time"
                        value={config.champion.rotationTime}
                        onChange={(e) => patch((c) => ({ ...c, champion: { ...c.champion, rotationTime: e.target.value } }))}
                      />
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Auto-select</b>
                      <span>Pick the highest-momentum candidate automatically, or require an editor.</span>
                    </div>
                    <div className="ctrl">
                      <div className="seg">
                        <button className={config.champion.autoSelect === "editor" ? "active" : ""} onClick={() => patch((c) => ({ ...c, champion: { ...c.champion, autoSelect: "editor" } }))}>
                          Editor approves
                        </button>
                        <button className={config.champion.autoSelect === "auto" ? "active" : ""} onClick={() => patch((c) => ({ ...c, champion: { ...c.champion, autoSelect: "auto" } }))}>
                          Fully auto
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Cooldown</b>
                      <span>Weeks before a past champion can win again.</span>
                    </div>
                    <div className="ctrl">
                      <div className="range-wrap">
                        <input
                          type="range"
                          min={0}
                          max={12}
                          value={config.champion.cooldownWeeks}
                          onChange={(e) => patch((c) => ({ ...c, champion: { ...c.champion, cooldownWeeks: +e.target.value } }))}
                        />
                        <span className="rv">{config.champion.cooldownWeeks} wks</span>
                      </div>
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Run now</b>
                      <span>Trigger the champion rotation job immediately.</span>
                    </div>
                    <div className="ctrl row" style={{ gap: 10 }}>
                      <button className="btn sm" disabled={jobMut.isPending} onClick={() => jobMut.mutate()}>
                        {jobMut.isPending ? "Running…" : "Run champion job"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Media */}
                <div className="card pad set-section" id="media">
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Media limits</h3>
                  <p className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>Constraints on user and editorial uploads.</p>
                  <div className="set-field">
                    <div className="lab">
                      <b>Max photos per spot</b>
                    </div>
                    <div className="ctrl">
                      <input
                        className="input"
                        style={{ maxWidth: 120 }}
                        type="number"
                        value={config.media.maxPhotosPerSpot}
                        onChange={(e) => patch((c) => ({ ...c, media: { ...c.media, maxPhotosPerSpot: +e.target.value } }))}
                      />
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Max file size</b>
                    </div>
                    <div className="ctrl">
                      <div className="range-wrap">
                        <input
                          type="range"
                          min={2}
                          max={20}
                          value={config.media.maxFileSizeMb}
                          onChange={(e) => patch((c) => ({ ...c, media: { ...c.media, maxFileSizeMb: +e.target.value } }))}
                        />
                        <span className="rv">{config.media.maxFileSizeMb} MB</span>
                      </div>
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Auto-generate duotone</b>
                      <span>Apply the category duotone treatment to new thumbnails.</span>
                    </div>
                    <div className="ctrl">
                      <Toggle on={config.media.autoDuotone} onClick={() => patch((c) => ({ ...c, media: { ...c.media, autoDuotone: !c.media.autoDuotone } }))} />
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Strip EXIF / GPS</b>
                      <span>Remove location metadata from user photos on upload.</span>
                    </div>
                    <div className="ctrl">
                      <Toggle on={config.media.stripExif} onClick={() => patch((c) => ({ ...c, media: { ...c.media, stripExif: !c.media.stripExif } }))} />
                    </div>
                  </div>
                </div>

                {/* Auth */}
                <div className="card pad set-section" id="auth">
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Auth & session</h3>
                  <div className="set-field">
                    <div className="lab">
                      <b>Session length</b>
                    </div>
                    <div className="ctrl">
                      <select
                        className="input"
                        style={{ maxWidth: 180 }}
                        value={config.auth.sessionLengthHours}
                        onChange={(e) => patch((c) => ({ ...c, auth: { ...c.auth, sessionLengthHours: +e.target.value } }))}
                      >
                        <option value={8}>8 hours</option>
                        <option value={24}>24 hours</option>
                        <option value={168}>7 days</option>
                      </select>
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Require 2FA for admins</b>
                    </div>
                    <div className="ctrl">
                      <Toggle on={config.auth.require2faForAdmins} onClick={() => patch((c) => ({ ...c, auth: { ...c.auth, require2faForAdmins: !c.auth.require2faForAdmins } }))} />
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Allowed email domains</b>
                      <span>Only these domains can hold console roles.</span>
                    </div>
                    <div className="ctrl">
                      <input
                        className="input"
                        value={config.auth.allowedDomains.join(", ")}
                        onChange={(e) => patch((c) => ({ ...c, auth: { ...c.auth, allowedDomains: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } }))}
                      />
                    </div>
                  </div>
                </div>

                {/* Flags */}
                <div className="card pad set-section" id="flags">
                  <h3 style={{ fontSize: 16, marginBottom: 10 }}>Feature flags</h3>
                  {(
                    [
                      ["collectionsV2", "Collections v2", "New editorial collection covers"],
                      ["visitStreaks", "Visit streaks", "Reward repeat evening explorers"],
                      ["aiVibeSuggestions", "AI vibe suggestions", "Suggest vibes from spot photos · internal only"],
                      ["pushNotifications", "Push notifications", "Champion & nearby-spot alerts"],
                    ] as const
                  ).map(([key, label, desc]) => (
                    <div className="flag" key={key}>
                      <div className="meta">
                        <b>{label}</b>
                        <span>{desc}</span>
                      </div>
                      <div className="row" style={{ marginLeft: "auto", gap: 10 }}>
                        <span className={`pill ${config.flags[key] ? "ok" : ""}`}>
                          <span className="dot" /> {config.flags[key] ? "On" : "Off"}
                        </span>
                        <Toggle on={config.flags[key]} onClick={() => patch((c) => ({ ...c, flags: { ...c.flags, [key]: !c.flags[key] } }))} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Brand */}
                <div className="card pad set-section" id="brand">
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Brand assets</h3>
                  <p className="muted" style={{ fontSize: 12.5, marginBottom: 8 }}>Tokens shared between the app and console.</p>
                  <div className="set-field">
                    <div className="lab">
                      <b>Palette</b>
                    </div>
                    <div className="ctrl row" style={{ gap: 8 }}>
                      {["--ink", "--cream", "--ember", "--moss", "--gold", "--rose"].map((v) => (
                        <div key={v} title={v} style={{ width: 30, height: 30, borderRadius: 7, background: `var(${v})` }} />
                      ))}
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Wordmark</b>
                      <span>Noto Serif Ethiopic.</span>
                    </div>
                    <div className="ctrl">
                      <span style={{ fontFamily: "var(--ethiopic)", fontSize: 28, color: "var(--ink)" }}>ፍና</span>
                    </div>
                  </div>
                </div>

                {/* Maintenance */}
                <div className="card pad set-section danger-zone" id="maint">
                  <h3 style={{ fontSize: 16, marginBottom: 4, color: "var(--danger)" }}>Maintenance</h3>
                  <div className="set-field">
                    <div className="lab">
                      <b>Maintenance mode</b>
                      <span>Show a holding screen to all explorers. Admins keep access.</span>
                    </div>
                    <div className="ctrl">
                      <Toggle on={config.maintenance.maintenanceMode} onClick={() => patch((c) => ({ ...c, maintenance: { maintenanceMode: !c.maintenance.maintenanceMode } }))} />
                    </div>
                  </div>
                  <div className="set-field">
                    <div className="lab">
                      <b>Purge removed reviews</b>
                      <span>Not yet supported by the backend.</span>
                    </div>
                    <div className="ctrl">
                      <button className="btn sm danger" onClick={() => toast("Purge endpoint not implemented yet", "danger")}>
                        Purge…
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sticky save bar inside the single scroll container */}
                <div className="savebar">
                  <span className="muted" style={{ fontSize: 12.5 }}>
                    {dirty ? "You have unsaved changes" : settingsQ.data?.updatedAt ? `Last saved ${new Date(settingsQ.data.updatedAt).toLocaleString()}` : "All changes saved"}
                  </span>
                  <div style={{ flex: 1 }} />
                  <button className="btn sm" disabled={!dirty} onClick={() => settingsQ.data && (setConfig(settingsQ.data.config), setDirty(false))}>
                    Discard
                  </button>
                  <button className="btn primary sm" disabled={!dirty || saveMut.isPending} onClick={() => config && saveMut.mutate(config)}>
                    {saveMut.isPending ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
