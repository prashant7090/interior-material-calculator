import { useEffect, useRef, useState } from "react";

const hardwareCatalog = [
  { id: "drawer", title: "Drawer Channels", items: ["18-inch drawer channel", "16-inch drawer channel", "14-inch drawer channel", "12-inch drawer channel", "10-inch drawer channel"] },
  { id: "cupboard", title: "Cupboard Channels", items: ["6-feet cupboard channel", "8-feet cupboard channel"] },
  { id: "hinge", title: "Hinges", items: ["OC hinges", "8C hinges", "W hinges"] },
  { id: "nail", title: "Khila (Nails)", items: ["14 × 2-inch khila", "14 × 1½-inch khila", "14 × 1¼-inch khila", "17 × 1-inch khila", "19 × 1-inch khila"] },
  { id: "screw", title: "Screws", items: ["10 × 75 mm screw", "50 × 6 mm screw", "32 × 8 mm screw", "19 × 6 mm screw", "38 × 8 mm screw", "13 × 6 mm screw", "13 × 4 mm screw"] },
] as const;

const boardCatalog = [
  {
    id: "plywood",
    title: "Plywood / Board",
    items: [18, 12, 8, 25, 19].flatMap((thickness) =>
      [8, 7].map((length) => `${thickness} mm · ${length} × 4 feet`),
    ),
  },
  {
    id: "mdf",
    title: "MDF / HDMR Boards",
    items: [6, 12, 18].map((thickness) => `MDF HDMR · ${thickness} mm`),
  },
  {
    id: "laminate",
    title: "Laminate & Adhesives",
    items: ["All-white laminate", "Fevicol", "40-meter ABRO Masking Tape"],
  },
] as const;

const pages = [{ id: "hardware", label: "Hardware", icon: "hardware" }, { id: "board", label: "Board", icon: "board" }] as const;
type Page = (typeof pages)[number]["id"];
type CopyStatus = "idle" | "done" | "manual";
const currentPage = (): Page => window.location.hash === "#board" ? "board" : "hardware";

const catalogs = {
  hardware: hardwareCatalog,
  board: boardCatalog,
} as const;

const paths = {
  hardware: "m8 3-5 5v8l5 5h8l5-5V8l-5-5H8Zm8 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  board: "M4 6h16v12H4zM4 10h16M8 14h7",
  drawer: "M3 7h18v10H3zM6 12h12M6 10v4m12-4v4",
  cupboard: "M3 7h18M3 17h18M6 7v10m12-10v10M10 12h4",
  hinge: "M11 6H4v12h7m2-12h7v12h-7M11 4h2v16h-2zM7 9h.01M7 15h.01M17 9h.01M17 15h.01",
  nail: "m6 4 7 7m-5-4 11 11 1 2-2-1L7 8",
  screw: "m4 8 4-4m-3 3 13 13 2 0v-2L7 5m3 6 3-3m0 6 3-3m0 6 3-3",
  plywood: "m3 8 9-5 9 5-9 5-9-5Zm0 0v4l9 5 9-5V8M3 12v4l9 5 9-5v-4",
  mdf: "M3 6h18v12H3zM3 14h18M6 9h.01M10 11h.01M14 9h.01M18 11h.01",
  laminate: "M4 7h16v10H4zM7 14l4-4m1 4 4-4",
  chevron: "m6 9 6 6 6-6",
  copy: "M9 8h11v13H9zM15 5V3H4v13h2",
  list: "M8 5H5v16h14V5h-3m-8-2h8v4H8zM9 12h6m-6 4h6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
} as const;

function Icon({ name, className = "size-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

function QuantityRow({ name, value, onChange }: { name: string; value: string; onChange: (value: string | ((current: string) => string)) => void }) {
  const adjust = (delta: number) => onChange((current) => String(Math.max(0, Math.min(999999, Number(current) + delta))));
  return (
    <li className={`flex min-h-15 items-center justify-between gap-2 px-3 py-2 sm:px-5 ${Number(value) > 0 ? "bg-brand-mist/50" : ""}`}>
      <span className="min-w-0 text-sm font-medium">{name}</span>
      <div className="flex shrink-0 items-center rounded-lg border border-brand-line bg-white">
        <button type="button" aria-label={`Decrease ${name} quantity`} disabled={Number(value) === 0} onClick={() => adjust(-1)} className="grid size-11 place-items-center rounded-l-lg text-brand-green enabled:hover:bg-brand-mist disabled:cursor-not-allowed disabled:text-[#64716a]">
          <Icon name="minus" className="size-4" />
        </button>
        <input
          aria-label={`${name} quantity`}
          inputMode="numeric"
          type="text"
          maxLength={6}
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={() => onChange((current) => String(Number(current)))}
          onChange={(event) => { if (/^\d{0,6}$/.test(event.target.value)) onChange(event.target.value); }}
          className="h-11 w-11 rounded-sm text-center text-sm font-semibold tabular-nums sm:w-13"
        />
        <button type="button" aria-label={`Increase ${name} quantity`} disabled={Number(value) >= 999999} onClick={() => adjust(1)} className="grid size-11 place-items-center rounded-r-lg text-brand-green enabled:hover:bg-brand-mist disabled:cursor-not-allowed disabled:text-[#64716a]">
          <Icon name="plus" className="size-4" />
        </button>
      </div>
    </li>
  );
}

function App() {
  const [page, setPage] = useState(currentPage);
  const [selections, setSelections] = useState<Record<Page, Record<string, string>>>({ hardware: {}, board: {} });
  const [open, setOpen] = useState<Set<string>>(() => new Set(["drawer", "plywood"]));
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const copyRequest = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousPage = useRef(page);
  const catalog = catalogs[page];
  const label = pages.find((item) => item.id === page)?.label;
  const quantities = selections[page];

  useEffect(() => {
    const sync = () => setPage(currentPage());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (previousPage.current === page) return;
    previousPage.current = page;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [page]);

  const selected = pages.map((section) => ({
    ...section,
    groups: catalogs[section.id].map((group) => ({
      ...group,
      items: group.items
        .map((name) => ({ name, quantity: Number(selections[section.id][name] ?? 0) }))
        .filter((item) => item.quantity > 0),
    })).filter((group) => group.items.length > 0),
  })).filter((section) => section.groups.length > 0);
  const count = selected.flatMap((section) => section.groups).reduce((total, group) => total + group.items.length, 0);
  const listText = [
    "*Interior Material List*",
    "",
    ...selected.flatMap((section) => [
      `*${section.label.toUpperCase()}*`,
      "",
      ...section.groups.flatMap((group) => [
        `*${group.title}*`,
        ...group.items.map(({ name, quantity }) => `• ${name}: ${quantity}`),
        "",
      ]),
    ]),
  ].join("\n").trimEnd();

  const copyList = async () => {
    const request = ++copyRequest.current;
    try {
      await navigator.clipboard.writeText(listText);
      if (copyRequest.current === request) setCopyStatus("done");
    } catch {
      if (copyRequest.current === request) setCopyStatus("manual");
    }
  };

  return (
    <div className="min-h-dvh">
      <header className="border-b border-brand-line bg-white">
        <div className="mx-auto flex max-w-6xl justify-start px-4 py-3 sm:px-8 lg:py-4">
          <nav aria-label="Material pages" className="flex gap-1 rounded-xl bg-brand-paper p-1">
            {pages.map((item) => (
              <a key={item.id} href={`#${item.id}`} aria-current={page === item.id ? "page" : undefined} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ${page === item.id ? "bg-white text-brand-green shadow-sm" : "text-brand-muted hover:bg-brand-mist"}`}>
                <Icon name={item.icon} className="size-4" /> {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 pb-12 sm:px-8 sm:pt-8">
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
              <section aria-labelledby="catalog-title" className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-x-3">
                  <div>
                    <h1 id="catalog-title" ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight">{label} catalog</h1>
                    <p className="mt-1 text-sm text-brand-muted">Set a quantity to add an item to your list.</p>
                  </div>
                  <a href="#selection-summary" onClick={(event) => {
                    event.preventDefault();
                    const summary = document.getElementById("selection-summary");
                    summary?.focus({ preventScroll: true });
                    summary?.scrollIntoView();
                  }} className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-brand-green hover:bg-brand-mist lg:hidden">View list ({count})</a>
                </div>
                <div className="mt-4 space-y-3">
                  {catalog.map((group) => {
                    const selectedCount = group.items.filter((item) => Number(quantities[item]) > 0).length;
                    const expanded = open.has(group.id);
                    return (
                      <article key={group.id} className="rounded-xl border border-brand-line bg-white">
                        <h2>
                          <button type="button" aria-expanded={expanded} aria-controls={`items-${group.id}`} onClick={() => {
                            setOpen((current) => {
                              const next = new Set(current);
                              if (next.has(group.id)) next.delete(group.id);
                              else next.add(group.id);
                              return next;
                            });
                          }} className="flex min-h-17 w-full items-center gap-3 rounded-xl px-3 py-3 text-left enabled:hover:bg-brand-mist/50 sm:px-4">
                            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-mist text-brand-green"><Icon name={group.id} /></span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-base font-semibold">{group.title}</span>
                              <span className="mt-0.5 block text-sm font-normal text-brand-muted">{group.items.length} {group.items.length === 1 ? "option" : "options"}{selectedCount > 0 && ` · ${selectedCount} selected`}</span>
                            </span>
                            <Icon name="chevron" className={`size-5 shrink-0 text-brand-green ${expanded ? "rotate-180" : ""}`} />
                          </button>
                        </h2>
                        <ul id={`items-${group.id}`} hidden={!expanded} className="divide-y divide-brand-line rounded-b-xl border-t border-brand-line">
                          {group.items.map((item) => (
                            <QuantityRow key={item} name={item} value={quantities[item] ?? "0"} onChange={(next) => {
                              copyRequest.current++;
                              setCopyStatus("idle");
                              setSelections((current) => ({
                                ...current,
                                [page]: { ...current[page], [item]: typeof next === "function" ? next(current[page][item] ?? "0") : next },
                              }));
                            }} />
                          ))}
                        </ul>
                      </article>
                    );
                  })}
                </div>
              </section>

              <aside id="selection-summary" tabIndex={-1} aria-labelledby="selection-title" className="rounded-2xl border border-brand-line bg-white lg:sticky lg:top-5">
                <div className="flex items-center justify-between gap-3 border-b border-brand-line px-5 py-4">
                  <h2 id="selection-title" className="flex items-center gap-2.5 text-base font-semibold"><Icon name="list" className="size-5 text-brand-green" /> Your material list</h2>
                  <span aria-live="polite" className="rounded-full bg-brand-mist px-2.5 py-1 text-xs font-semibold text-brand-green">{count} {count === 1 ? "item" : "items"}</span>
                </div>
                {count === 0 ? (
                  <div className="px-5 py-7 text-center">
                    <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-brand-mist text-brand-green"><Icon name="list" /></span>
                    <p className="text-sm font-semibold">No materials selected</p>
                    <p className="mx-auto mt-1.5 max-w-56 text-sm leading-relaxed text-brand-muted">Set quantities on either page to add items to this list.</p>
                  </div>
                ) : (
                  <div className="max-h-80 divide-y divide-brand-line overflow-y-auto px-5">
                    {selected.map((section) => (
                      <section key={section.id} className="space-y-3 py-3">
                        <h3 className="text-sm font-semibold text-brand-green">{section.label}</h3>
                        {section.groups.map((group) => (
                          <div key={group.id} className="space-y-2">
                            <h4 className="text-sm font-semibold text-brand-muted">{group.title}</h4>
                            <ul className="space-y-2">
                              {group.items.map(({ name, quantity }) => (
                                <li key={name} className="flex justify-between gap-3 text-sm"><span>{name}</span><strong className="tabular-nums">{quantity}</strong></li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </section>
                    ))}
                  </div>
                )}
                <div className="border-t border-brand-line p-4">
                  <button type="button" disabled={count === 0} onClick={copyList} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-green px-3 text-sm font-semibold text-white enabled:hover:bg-brand-ink disabled:cursor-not-allowed disabled:bg-brand-mist disabled:text-brand-muted">
                    <Icon name="copy" className="size-4" /> {copyStatus === "done" ? "List copied" : "Copy material list"}
                  </button>
                  <p role="status" className="mt-2.5 text-center text-sm text-brand-muted">{copyStatus === "done" ? "Ready to paste into WhatsApp." : copyStatus === "manual" ? "Clipboard unavailable. Select and copy the list below." : "Formatted for WhatsApp"}</p>
                  {copyStatus === "manual" && <textarea aria-label="Material list to copy" readOnly value={listText} rows={5} onFocus={(event) => event.target.select()} className="mt-3 w-full rounded-lg border border-brand-line p-2 text-sm" />}
                </div>
              </aside>
            </div>
            <p className="mt-6 border-t border-brand-line pt-4 text-sm text-brand-muted">Selections are kept while you switch pages and reset when you reload.</p>
      </main>
    </div>
  );
}

export default App;
