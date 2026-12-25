import { ComponentInstanceIcon, DownloadIcon } from "@radix-ui/react-icons";

/**
 * The top of the About page as if Miranda were a selected layer in Figma:
 * her headshot, selected, on the left, and the Design panel describing her
 * on the right, down to her fill colour and an export for her resume.
 */
export default function Inspector({ intro, properties, interests, resume }) {
  return (
    <div className="grid gap-6 md:grid-cols-12 md:gap-0">
      <Selected intro={intro} />
      <Panel properties={properties} interests={interests} resume={resume} />
    </div>
  );
}

function Selected({ intro }) {
  return (
    <div className="flex flex-col items-center justify-center px-2 py-10 text-center md:col-span-7 md:border md:border-r-0 md:border-line md:bg-frame md:px-12 md:py-16">
      {/* A circle selected the way Figma selects an ellipse: a ring on the
          shape, handles on its bounding box and the size underneath. */}
      <div className="relative">
        <img
          src="/pictures/headshot_circle.png"
          alt="Miranda's headshot"
          className="block h-36 w-36 rounded-full object-cover md:h-44 md:w-44"
          fetchPriority="high"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full ring-[1.5px] ring-accent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-accent/40"
        />
        {[
          "-top-[5px] -left-[5px]",
          "-top-[5px] -right-[5px]",
          "-bottom-[5px] -left-[5px]",
          "-right-[5px] -bottom-[5px]",
        ].map((spot) => (
          <span
            key={spot}
            aria-hidden="true"
            className={`pointer-events-none absolute h-2.5 w-2.5 border-[1.5px] border-accent bg-white ${spot}`}
          />
        ))}
        <span
          aria-hidden="true"
          className="absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-[3px] bg-accent px-1 py-px text-[11px] leading-4 font-medium whitespace-nowrap text-on-accent tabular-nums"
        >
          Hug × Hug
        </span>
      </div>

      <h1 className="mt-12 font-hand text-[44px] leading-none md:text-[56px]">
        mirmirmirr
      </h1>
      <p className="mt-6 max-w-[48ch] text-[15px] md:text-base">{intro}</p>
    </div>
  );
}

function Panel({ properties, interests, resume }) {
  return (
    <aside
      aria-label="About Miranda"
      className="border border-line bg-frame text-[13px] md:col-span-5"
    >
      {/* The tabs along the top of Figma's right sidebar. */}
      <div
        aria-hidden="true"
        className="flex gap-4 border-b border-line px-4 py-2.5 text-[12px] font-medium"
      >
        <span>Design</span>
        <span className="text-muted">Prototype</span>
      </div>

      <Section>
        <div className="flex items-center gap-2 font-semibold">
          <ComponentInstanceIcon
            aria-hidden="true"
            className="h-3.5 w-3.5 text-accent"
          />
          Miranda Zheng
        </div>
        <p className="mt-1 text-[12px] text-muted">
          instance of <span className="font-hand text-[15px]">mirmirmirr</span>
        </p>
      </Section>

      {properties.map((group) => (
        <Section key={group.label} title={group.label}>
          <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
            {group.rows.map(([name, value]) => (
              <div key={name} className="contents">
                <dt className="text-muted">{name}</dt>
                <dd className="rounded-[4px] bg-background px-2 py-0.5">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      ))}

      <Section title="Fill">
        <div className="flex items-center gap-2 rounded-[4px] bg-background px-2 py-1">
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-[3px] bg-lavender ring-1 ring-black/10"
          />
          <span className="font-mono text-[12px] tracking-wide">A7A8C6</span>
          <span className="ml-auto text-muted">periwinkle!</span>
        </div>
      </Section>

      <Section title="Interests">
        <ul className="flex flex-wrap gap-1.5">
          {interests.map((tag) => (
            <li
              key={tag}
              className="rounded-md bg-lavender/30 px-1.5 py-0.5 text-[12px] dark:bg-accent/25"
            >
              {tag}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Export" last>
        <a
          href={resume.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-2 rounded-md border border-line px-3 py-2 transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
        >
          <DownloadIcon aria-hidden="true" className="h-4 w-4" />
          <span className="font-medium">Export resume</span>
          <span className="ml-auto hidden truncate text-[12px] text-muted group-hover:text-on-accent sm:inline">
            {resume.file}
          </span>
        </a>
      </Section>
    </aside>
  );
}

function Section({ title, last, children }) {
  return (
    <section className={last ? "px-4 py-3" : "border-b border-line px-4 py-3"}>
      {title && <h2 className="mb-2 text-[12px] font-semibold">{title}</h2>}
      {children}
    </section>
  );
}
