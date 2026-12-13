import Link from "next/link";

const NAV = [
  // Points at the index, not one series: hardcoding a flagship breaks as soon
  // as a second series exists.
  { href: "/topics", label: "السلاسل" },
  { href: "/news", label: "الأخبار" },
  { href: "/glossary", label: "المصطلحات" },
  { href: "/sources", label: "المصادر" },
  { href: "/standards", label: "المعايير" },
];

/** Brand mark. The PNG is transparent, so it sits on the ink canvas as-is. */
export function BrandMark({
  className = "h-9",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt=""
      width={130}
      height={160}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      {...(priority ? { fetchPriority: "high" as const } : {})}
      className={`${className} w-auto shrink-0`}
    />
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-ink-line bg-ink/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 pt-2 md:h-16 md:flex-nowrap md:pt-0">
          <Link href="/" className="group flex items-center gap-3 shrink-0">
            <BrandMark className="h-9" priority />
            <span className="font-display text-xl font-extrabold tracking-tight">
              وكلاء
              <span className="text-signal transition-colors group-hover:text-paper">
                .
              </span>
            </span>
          </Link>

          <div className="contents md:flex md:items-center md:gap-6">
            {/* Plain GET form: site search works with zero JavaScript. */}
            <form action="/search" className="hidden md:block">
              <label htmlFor="nav-search" className="sr-only">
                ابحث في الموقع
              </label>
              <input
                id="nav-search"
                name="q"
                type="search"
                placeholder="ابحث…"
                className="w-32 border border-ink-line bg-ink-raise px-3 py-1.5 text-sm text-paper placeholder:text-paper-dim focus:w-48 transition-all focus:border-signal focus:outline-none"
              />
            </form>

            <Link href="/search" className="py-2 text-sm text-signal md:hidden">
              البحث
            </Link>
            <nav aria-label="الأقسام" className="flex w-full flex-wrap items-center justify-between gap-x-2 text-sm text-paper-dim md:w-auto md:flex-nowrap md:gap-5">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="py-2.5 hover:text-paper transition-colors"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

const COLUMNS = [
  {
    title: "الأقسام",
    links: [
      { href: "/topics", label: "السلاسل" },
      { href: "/news", label: "الأخبار" },
      { href: "/glossary", label: "المصطلحات" },
      { href: "/sources", label: "المصادر" },
      { href: "/search", label: "البحث" },
    ],
  },
  {
    title: "عن المنصة",
    links: [
      { href: "/standards", label: "معايير النشر" },
      { href: "/corrections", label: "سياسة التصحيحات" },
      { href: "/about", label: "عن الموقع" },
    ],
  },
  {
    title: "أدوات",
    links: [
      { href: "/contact", label: "تواصل معنا" },
      { href: "/feed.xml", label: "خلاصة RSS" },
      { href: "/sitemap.xml", label: "خريطة الموقع" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-ink-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 py-9">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-full md:col-span-1">
            <div className="flex items-center gap-3">
              <BrandMark className="h-11" />
              <p className="font-display text-lg font-bold">
                وكلاء<span className="text-signal">.</span>
              </p>
            </div>
            <p className="mt-3 text-sm text-paper-dim leading-relaxed max-w-xs">
              منصة عربية متخصصة في وكلاء الذكاء الاصطناعي: أخبار موثّقة، شروح،
              ومصطلحات معرّفة — كل مادة بمصادرها.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-xs text-paper mb-3">{col.title}</p>
              <ul className="space-y-2 text-sm text-paper-dim">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="py-2.5 hover:text-paper transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}