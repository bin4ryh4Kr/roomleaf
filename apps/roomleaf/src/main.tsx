import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AppearanceSettings,
  initializeAppearance,
  AiModelCard,
  AppLock,
  AppLockSettings,
  CompanyProfileSettings,
  applyResidentialSurvey,
  DataVault,
  DocumentDesk,
  HomeAiAssist,
  OperationsDesk,
  estimateFromResidential,
  DEFAULT_COSTS,
  DEFAULT_RATES,
  DEFAULT_RES,
  INDUSTRY_COSTS,
  INDUSTRY_RATES,
  PhotoSurvey,
  residential,
  readRecords,
  saveRecord,
  type Costs,
  type Rates,
  type ResBid,
  type SurveyRoom,
} from "@cleaning/core";
import "./style.css";
import "../../../packages/core/src/appearance.css";
initializeAppearance("roomleaf");

const bidKey = "roomleaf:homes:v1";
const ratesKey = "roomleaf:rates:v1";
const costsKey = "roomleaf:costs:v1";
const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n,
  );
function load<T>(key: string, fallback: T): T {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key) || "{}") };
  } catch {
    return fallback;
  }
}
function Field({
  label,
  value,
  onChange,
  type = "number",
  min = 0,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  min?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        aria-label={label}
        type={type}
        min={type === "number" ? min : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function App() {
  const [view, setView] = useState<
    | "home"
    | "walkthrough"
    | "scan"
    | "price"
    | "documents"
    | "operations"
    | "preferences"
    | "settings"
  >("home");
  const [moreOpen, setMoreOpen] = useState(false);
  const [bid, setBid] = useState<ResBid>(() => load("roomleaf:in-progress:v1", { ...DEFAULT_RES, job: "standard" }));
  const [rates, setRates] = useState<Rates>(() =>
    load(ratesKey, INDUSTRY_RATES()),
  );
  const [costs, setCosts] = useState<Costs>(() =>
    load(costsKey, INDUSTRY_COSTS()),
  );
  const [records, setRecords] = useState(() => readRecords<ResBid>(bidKey));
  const [notice, setNotice] = useState("");
  // Android can close the app while the camera is open, so keep the estimate in progress on the phone.
  useEffect(() => { try { localStorage.setItem("roomleaf:in-progress:v1", JSON.stringify(bid)); } catch { /* storage full: the Save button reports it */ } }, [bid]);
  useEffect(() => {
    const pricing = () => { setRates(load(ratesKey, INDUSTRY_RATES())); setCosts(load(costsKey, INDUSTRY_COSTS())); };
    const recordsChanged = () => setRecords(readRecords<ResBid>(bidKey));
    window.addEventListener("cleaning:pricing-changed", pricing);
    window.addEventListener("cleaning:records-changed", recordsChanged);
    return () => { window.removeEventListener("cleaning:pricing-changed", pricing); window.removeEventListener("cleaning:records-changed", recordsChanged); };
  }, []);
  useEffect(() => { setMoreOpen(false); window.scrollTo(0, 0); }, [view]);
  const result = residential(bid, costs, rates);
  const tier = rates.tiers.find((t) => bid.sqft <= t[0]) || rates.tiers.at(-1)!;
  const configured =
    bid.job === "hourly"
      ? rates.hourly > 0
      : bid.sqft > 0 &&
        (bid.job === "weekly" || bid.job === "biweekly" || bid.job === "monthly"
          ? tier[1] > 0 && tier[2] > 0
          : tier[{ standard: 1, deep: 2, move: 3 }[bid.job]] > 0);
  const costConfigured =
    costs.wage > 0 &&
    costs.speedStd > 0 &&
    costs.speedDeep > 0 &&
    costs.speedMove > 0;
  const setNumber = (key: keyof ResBid, value: string) =>
    setBid((b) => ({ ...b, [key]: Math.max(0, Number(value) || 0) }));
  const save = () => {
    if (!configured) {
      setNotice("Set the price for this service and home size before saving.");
      return;
    }
    if (!bid.client.trim()) {
      setNotice("Enter a client name before saving.");
      return;
    }
    const next = saveRecord(bidKey, bid);
    setBid(next[0].value);
    setRecords(next);
    setNotice("Home estimate saved on this device.");
  };
  const setTier = (index: number, col: number, value: string) =>
    setRates((r) => ({
      ...r,
      tiers: r.tiers.map((t, i) =>
        i === index
          ? t.map((n, j) => (j === col ? Math.max(0, Number(value) || 0) : n))
          : t,
      ),
    }));
  return (
    <div className="app">
      <header>
        <div className="brand">
          <span className="mark">✳</span>
          <div>
            <strong>roomleaf</strong>
            <small>Home cleaning studio</small>
          </div>
        </div>
        <button className="plain" onClick={() => setView("preferences")}>
          Settings
        </button>
      </header>
      <main>
        {view === "home" ? (
          <>
            <section className="hero">
              <div className="eyebrow">
                A clearer path from walkthrough to yes
              </div>
              <h1>A home deserves a thoughtful estimate.</h1>
              <p>Build a clean, confident quote one detail at a time.</p>
              <button
                className="primary"
                onClick={() => {
                  setBid({ ...DEFAULT_RES, job: "standard" });
                  setView("walkthrough");
                }}
              >
                Start a home estimate <span>→</span>
              </button>
              {(!!bid.survey?.length || !!bid.client.trim() || bid.sqft > 0) && <button className="secondary" onClick={() => setView("walkthrough")}>Continue {bid.client.trim() || "the home in progress"}</button>}
            </section>
            <section className="list">
              <div className="sectionHead">
                <h2>Recent homes</h2>
                <span>{records.length} saved</span>
              </div>
              {records.length ? (
                records.map((r) => (
                  <button
                    className="record"
                    key={r.id}
                    onClick={() => {
                      setBid(r.value);
                      setView("walkthrough");
                    }}
                  >
                    <span>
                      <b>{r.value.client}</b>
                      <small>
                        {new Date(r.updatedAt).toLocaleDateString()} ·{" "}
                        {r.value.sqft.toLocaleString()} sq ft
                      </small>
                    </span>
                    <span>→</span>
                  </button>
                ))
              ) : (
                <p className="empty">
                  Your first estimate starts with a walkthrough.
                </p>
              )}
            </section>
          </>
        ) : null}
        {view === "walkthrough" ? (
          <>
            <div className="step">01 / HOME WALKTHROUGH</div>
            <h1>Tell us about the home.</h1>
            <p className="intro">
              The essentials first. You can refine the scope before sharing a
              price.
            </p>
            <div className="card">
              <Field
                label="Client or home name"
                type="text"
                value={bid.client}
                onChange={(v) => setBid((b) => ({ ...b, client: v }))}
              />
              <Field
                label="Square feet"
                value={bid.sqft || ""}
                onChange={(v) => setNumber("sqft", v)}
              />
              <div className="two">
                <Field
                  label="Bedrooms"
                  value={bid.beds || ""}
                  onChange={(v) => setNumber("beds", v)}
                />
                <Field
                  label="Full baths"
                  value={bid.full || ""}
                  onChange={(v) => setNumber("full", v)}
                />
              </div>
              <div className="two">
                <Field
                  label="Half baths"
                  value={bid.half || ""}
                  onChange={(v) => setNumber("half", v)}
                />
                <Field
                  label="Crew size"
                  value={bid.crew || ""}
                  onChange={(v) => setNumber("crew", v)}
                />
              </div>
              <label className="field">
                <span>Cleaning plan</span>
                <select
                  value={bid.job}
                  onChange={(e) =>
                    setBid((b) => ({
                      ...b,
                      job: e.target.value as ResBid["job"],
                    }))
                  }
                >
                  <option value="standard">One-time standard</option>
                  <option value="deep">Deep cleaning</option>
                  <option value="move">Move in / out</option>
                  <option value="weekly">Weekly</option>
                  <option value="biweekly">Every two weeks</option>
                  <option value="monthly">Monthly</option>
                  <option value="hourly">Hourly</option>
                </select>
              </label>
              <Field
                label="Condition adjustment %"
                value={bid.cond || ""}
                onChange={(v) => setNumber("cond", v)}
              />
              {bid.job === "hourly" && (
                <Field
                  label="Hours"
                  value={bid.hours || ""}
                  onChange={(v) => setNumber("hours", v)}
                />
              )}
            </div>
            <HomeAiAssist bid={bid} onApply={patch => setBid(current => ({ ...current, ...patch }))} />
            <div className="actions">
              <button className="secondary" onClick={() => setView("scan")}>
                Scan rooms
              </button>
              <button className="primary" onClick={() => setView("price")}>
                See the estimate →
              </button>
            </div>
          </>
        ) : null}
        {view === "scan" ? (
          <>
            <div className="step">02 / ROOM SCAN</div>
            <h1>Walk the rooms.</h1>
            <PhotoSurvey
              rooms={bid.survey || []}
              onChange={(rooms: SurveyRoom[]) =>
                setBid((b) => ({ ...b, survey: rooms, surveyComplete: false }))
              }
              onApply={(rooms: SurveyRoom[]) => {
                setBid((b) => ({
                  ...b,
                  ...applyResidentialSurvey(b, rooms, true),
                }));
                setView("price");
              }}
            />
            <button
              className="secondary"
              onClick={() => setView("walkthrough")}
            >
              Back to home
            </button>
          </>
        ) : null}
        {view === "price" ? (
          <>
            <div className="step">03 / ESTIMATE</div>
            <h1>{bid.client || "New home"}</h1>
            <p className="intro">
              A price that keeps the scope and the math together.
            </p>
            <div className="quote">
              <span>{bid.job === "hourly" ? "Hourly visit" : "Per visit"}</span>
              <strong>
                {configured ? money(result.main.price) : "Set your rates"}
              </strong>
              <small>
                {configured
                  ? `${result.main.hours.toFixed(1)} estimated labor hours · ${bid.sqft.toLocaleString()} sq ft`
                  : "Enter the price for this service and home size in Rates."}
              </small>
            </div>
            {result.first && (
              <div className="line">
                <span>First deep clean</span>
                <b>{configured ? money(result.first.price) : "—"}</b>
              </div>
            )}
            {result.rec && (
              <div className="line">
                <span>Recurring monthly</span>
                <b>{configured ? money(result.monthly) : "—"}</b>
              </div>
            )}
            <div className="line">
              <span>Estimated direct cost</span>
              <b>{costConfigured ? money(result.direct) : "Set cost inputs"}</b>
            </div>
            <div className="line">
              <span>Profit after overhead</span>
              <b>{configured && costConfigured ? money(result.profit) : "—"}</b>
            </div>
            {result.overSheet && (
              <p className="warning">
                Over the largest price tier. Review this quote manually.
              </p>
            )}
            {configured &&
              costConfigured &&
              result.main.price < result.floor && (
                <p className="warning">
                  This quote is below your 10% profit floor.
                </p>
              )}
            {notice && <p role="status">{notice}</p>}
            <div className="actions">
              <button
                className="secondary"
                onClick={() => setView("walkthrough")}
              >
                Edit home
              </button>
              <button className="primary" onClick={save}>
                Save quote
              </button>
              <button
                className="secondary"
                onClick={() => setView("documents")}
              >
                Documents →
              </button>
            </div>
          </>
        ) : null}
        {view === "documents" ? (
          <>
            <div className="step">04 / CLIENT DOCUMENTS</div>
            <h1>Ready to send.</h1>
            <DocumentDesk
              namespace="roomleaf"
              label="Home"
              showIntro={false}
              canCreate={configured && !!bid.client.trim()}
              makeEstimate={(existing) =>
                estimateFromResidential(bid, costs, rates, existing)
              }
            />
          </>
        ) : null}
        {view === "operations" ? (
          <>
            <div className="step">HOME / OPERATIONS</div>
            <h1>Keep work moving.</h1>
            <OperationsDesk
              app="roomleaf"
              onUseLead={(lead) => {
                setBid({
                  ...DEFAULT_RES,
                  client: lead.name,
                  sqft: lead.sqft,
                  job: "standard",
                  leadId: lead.id,
                });
                setView("walkthrough");
              }}
            />
          </>
        ) : null}
        {view === "preferences" && <><h1>Settings</h1><AppearanceSettings app="roomleaf" /><button className="settingsBusiness" onClick={() => setView("settings")}>Business profile, pricing and app lock →</button><DataVault app="roomleaf" /></>}
        {view === "settings" ? (
          <>
            <div className="step">YOUR BUSINESS / RATES</div>
            <h1>Set your prices.</h1>
            <CompanyProfileSettings namespace="roomleaf" />
            <AppLockSettings app="roomleaf" />
            <p className="intro">
              Example starting prices based on published ranges. Replace them with your local labor costs and actual market prices; your saved rates stay on this device.
            </p>
            <button className="secondary" onClick={() => { setRates(INDUSTRY_RATES()); setCosts(INDUSTRY_COSTS()); setNotice('Example rates loaded. Review them, then save rates.'); }}>Load example starting rates</button>
            <div className="card">
              <h2>Home price tiers</h2>
              <div className="rateHeader">
                <span>Sq ft</span>
                <span>Standard</span>
                <span>Deep</span>
                <span>Move</span>
              </div>
              {rates.tiers.map((tier, i) => (
                <div className="rateRow" key={i}>
                  <span>{tier[0].toLocaleString()}</span>
                  {[1, 2, 3].map((j) => (
                    <input
                      key={j}
                      aria-label={`${tier[0]} sq ft ${["", "standard", "deep", "move"][j]} price`}
                      type="number"
                      min="0"
                      value={tier[j] || ""}
                      onChange={(e) => setTier(i, j, e.target.value)}
                    />
                  ))}
                </div>
              ))}
              <h2>Service details</h2>
              <div className="two">
                <Field
                  label="Hourly rate"
                  value={rates.hourly || ""}
                  onChange={(v) =>
                    setRates((r) => ({
                      ...r,
                      hourly: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
                <Field
                  label="Minimum hourly hours"
                  value={rates.hourlyMin || ""}
                  onChange={(v) =>
                    setRates((r) => ({
                      ...r,
                      hourlyMin: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
              </div>
              <div className="two">
                <Field
                  label="Weekly discount %"
                  value={rates.off.weekly || ""}
                  onChange={(v) =>
                    setRates((r) => ({
                      ...r,
                      off: { ...r.off, weekly: Math.max(0, Number(v) || 0) },
                    }))
                  }
                />
                <Field
                  label="Every 2 weeks discount %"
                  value={rates.off.biweekly || ""}
                  onChange={(v) =>
                    setRates((r) => ({
                      ...r,
                      off: { ...r.off, biweekly: Math.max(0, Number(v) || 0) },
                    }))
                  }
                />
              </div>
              <div className="two">
                {([['Monthly discount %', 'monthly']] as const).map(([label, key]) => <Field key={key} label={label} value={rates.off[key]} onChange={v => setRates(r => ({ ...r, off: { ...r.off, [key]: Math.max(0, Number(v) || 0) } }))} />)}
              </div>
              <h2>Bathrooms and extras</h2>
              <div className="two">
                {(['standard', 'deep', 'move'] as const).flatMap(service => [<Field key={`full-${service}`} label={`${service} full bath $`} value={rates.bathFull[service]} onChange={v => setRates(r => ({ ...r, bathFull: { ...r.bathFull, [service]: Math.max(0, Number(v) || 0) } }))} />, <Field key={`half-${service}`} label={`${service} half bath $`} value={rates.bathHalf[service]} onChange={v => setRates(r => ({ ...r, bathHalf: { ...r.bathHalf, [service]: Math.max(0, Number(v) || 0) } }))} />])}
              </div>
              <div className="two">
                {([['Deposit %', 'depositPct'], ['Rush %', 'rush'], ['Sunday %', 'sunday'], ['Carpet minimum $', 'carpetMin']] as const).map(([label, key]) => <Field key={key} label={label} value={rates[key]} onChange={v => setRates(r => ({ ...r, [key]: Math.max(0, Number(v) || 0) }))} />)}
              </div>
              <div className="two">
                {(Object.keys(rates.addOns) as Array<keyof Rates['addOns']>).map(key => <Field key={key} label={`${key} add-on $`} value={rates.addOns[key]} onChange={v => setRates(r => ({ ...r, addOns: { ...r.addOns, [key]: Math.max(0, Number(v) || 0) } }))} />)}
              </div>
              <h2>Cost guardrails</h2>
              <div className="two">
                <Field
                  label="Hourly wage"
                  value={costs.wage || ""}
                  onChange={(v) =>
                    setCosts((c) => ({
                      ...c,
                      wage: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
                <Field
                  label="Burden %"
                  value={costs.burden || ""}
                  onChange={(v) =>
                    setCosts((c) => ({
                      ...c,
                      burden: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
              </div>
              <div className="two">
                <Field
                  label="Overhead %"
                  value={costs.overhead || ""}
                  onChange={(v) =>
                    setCosts((c) => ({
                      ...c,
                      overhead: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
                <Field
                  label="Supplies %"
                  value={costs.supplies || ""}
                  onChange={(v) =>
                    setCosts((c) => ({
                      ...c,
                      supplies: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
              </div>
              <div className="two">
                <Field
                  label="Standard sq ft / labor hour"
                  value={costs.speedStd || ""}
                  onChange={(v) =>
                    setCosts((c) => ({
                      ...c,
                      speedStd: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
                <Field
                  label="Deep sq ft / labor hour"
                  value={costs.speedDeep || ""}
                  onChange={(v) =>
                    setCosts((c) => ({
                      ...c,
                      speedDeep: Math.max(0, Number(v) || 0),
                    }))
                  }
                />
              </div>
              <Field
                label="Move sq ft / labor hour"
                value={costs.speedMove || ""}
                onChange={(v) =>
                  setCosts((c) => ({
                    ...c,
                    speedMove: Math.max(0, Number(v) || 0),
                  }))
                }
              />
            </div>
            <AiModelCard />

            <div className="actions">
              <button className="secondary" onClick={() => setView("home")}>
                Back
              </button>
              <button
                className="primary"
                onClick={() => {
                  localStorage.setItem(ratesKey, JSON.stringify(rates));
                  localStorage.setItem(costsKey, JSON.stringify(costs));
                  setNotice("Rates saved.");
                  setView("home");
                }}
              >
                Save rates
              </button>
            </div>
          </>
        ) : null}
      </main>
      <nav aria-label="Main navigation">
        <button
          className={view === "home" ? "active" : ""}
          onClick={() => setView("home")}
        >
          ⌂<span>Homes</span>
        </button>
        <button
          className={
            view === "walkthrough" || view === "price" || view === "scan"
              ? "active"
              : ""
          }
          onClick={() => setView("walkthrough")}
        >
          ✎<span>Estimate</span>
        </button>
        <button
          className={view === "documents" ? "active" : ""}
          onClick={() => setView("documents")}
        >
          ▤<span>Docs</span>
        </button>
        <button className={moreOpen || ["operations", "settings", "preferences"].includes(view) ? "active" : ""} aria-expanded={moreOpen} aria-controls="roomleaf-more" onClick={() => setMoreOpen(open => !open)}>⋯<span>More</span></button>
      </nav>
      {moreOpen && <div className="mobileMore" id="roomleaf-more">
        <button className="mobileMoreBackdrop" aria-label="Close more menu" onClick={() => setMoreOpen(false)} />
        <div className="mobileMoreSheet" role="dialog" aria-modal="true" aria-label="More sections">
          <div className="mobileMoreHeading"><strong>More in Roomleaf</strong><button aria-label="Close more menu" onClick={() => setMoreOpen(false)}>×</button></div>
          <button onClick={() => { setView("operations"); setMoreOpen(false); }}><span>☷</span><b>Work</b><small>Clients, crews and expenses</small></button>
          <button onClick={() => { setView("preferences"); setMoreOpen(false); }}><span>⚙</span><b>Settings</b><small>Appearance, backup and pricing</small></button>
        </div>
      </div>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppLock app="roomleaf"><App /></AppLock>
  </React.StrictMode>,
);
