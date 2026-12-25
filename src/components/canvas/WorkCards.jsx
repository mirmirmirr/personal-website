import { ArrowTopRightIcon } from "@radix-ui/react-icons";
import { cn } from "../../lib/classnames";

// Card contents for the work boards. Each takes the size tier the board
// computed: "compact" shows the essentials, "medium" adds the stack and a
// screenshot, "expanded" swaps the screenshot for the full description.
// `wide` puts the description beside the details; `stacked` is the mobile
// layout, where cards have no fixed height.

export function ExperienceContent({ item, tier, wide, stacked }) {
  const { title, company, duration, images = [], description } = item;

  const meta = (
    <div className="shrink-0">
      <div className="mb-3 flex gap-2">
        {images.map((src) => (
          <img
            key={src}
            src={src}
            alt=""
            className="h-12 w-auto"
            // A logo that hasn't been added yet leaves no broken image.
            onError={(e) => (e.currentTarget.hidden = true)}
          />
        ))}
      </div>
      <h3 className="leading-snug font-semibold">{company}</h3>
      <p className="text-[14px]">{title}</p>
      <Dates duration={duration} />
    </div>
  );

  return (
    <Layout
      meta={meta}
      description={description}
      expanded={tier === "expanded"}
      wide={wide}
      stacked={stacked}
    />
  );
}

export function ProjectContent({ item, tier, wide, stacked }) {
  const {
    title,
    site,
    stack,
    duration,
    images = [],
    github,
    description,
  } = item;

  const meta = (
    <div className="shrink-0">
      <h3 className="leading-snug font-semibold">
        {site ? (
          <a
            href={site}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-line decoration-2 underline-offset-[3px] hover:text-accent hover:decoration-accent"
          >
            {title}
          </a>
        ) : (
          title
        )}
      </h3>
      <Dates duration={duration} />
      <a
        href={github}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex items-center gap-0.5 text-[13px] underline underline-offset-2 hover:text-accent"
      >
        GitHub
        <ArrowTopRightIcon aria-hidden="true" className="h-3.5 w-3.5" />
      </a>
      {tier !== "compact" && (
        <ul aria-label="Built with" className="mt-3 flex flex-wrap gap-1.5">
          {stack.map((tech) => (
            <li
              key={tech}
              className="rounded-md bg-lavender/30 px-1.5 py-0.5 text-[12px] dark:bg-accent/25"
            >
              {tech}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <Layout
      meta={meta}
      description={description}
      expanded={tier === "expanded"}
      wide={wide}
      stacked={stacked}
      preview={images[0]}
    />
  );
}

function Layout({ meta, description, expanded, wide, stacked, preview }) {
  if (expanded) {
    return (
      <div
        className={cn(
          "h-full p-4",
          wide
            ? "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6"
            : "flex flex-col gap-4",
        )}
      >
        {/* With the description beside it, the details column has room
            to keep the screenshot. */}
        {wide && preview ? (
          <div className="flex min-h-0 flex-col gap-4">
            {meta}
            <img
              src={preview}
              alt=""
              className="min-h-0 w-full rounded-lg border border-line object-cover object-top"
            />
          </div>
        ) : (
          meta
        )}
        <Description paragraphs={description} scroll={!stacked} />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col p-4">
      {meta}
      {preview && <Preview src={preview} stacked={stacked} />}
      {/* Collapsed cards still give screen readers the full text. */}
      <div className="sr-only">
        {description.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}

function Dates({ duration }) {
  return (
    <div className="mt-0.5 text-[13px] text-muted">
      {duration.map((d) => (
        <div key={d}>{d}</div>
      ))}
    </div>
  );
}

function Description({ paragraphs, scroll }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 text-[14px] leading-relaxed",
        scroll && "min-h-0 overflow-y-auto overscroll-contain pr-1",
      )}
    >
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

// The screenshot peeks up from the bottom edge and lifts on hover.
function Preview({ src, stacked }) {
  return (
    <div
      className={cn(
        "relative -mx-1 mt-4 -mb-4 overflow-hidden",
        stacked ? "h-36" : "min-h-0 flex-1",
      )}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        className="absolute inset-x-0 top-0 w-full translate-y-3 rounded-t-lg border border-b-0 border-line object-cover object-top transition-transform duration-300 ease-out group-hover/card:translate-y-0"
      />
    </div>
  );
}
