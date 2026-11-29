import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import CopyPrompt from "@/components/guide/CopyPrompt";
import GuideBlocks from "@/components/guide/GuideBlocks";
import { getGuide, guides, type Section } from "@/content/guides";

type Props = { params: Promise<{ guide: string }> };

// only the slugs in src/content/guides.ts exist; anything else is a 404
export const dynamicParams = false;
export const generateStaticParams = () => guides.map((g) => ({ guide: g.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).guide);
  return { title: guide?.title };
}

const renderSection = (s: Section) => (
  <section key={s.title}>
    <h2 className="section">{s.title}</h2>
    <GuideBlocks blocks={s.blocks} />
  </section>
);

export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).guide);
  if (!guide) notFound();
  return (
    <PageShell eyebrow={`You commented ${guide.keyword}`} title={guide.title}>
      <p className="lead">{guide.intro}</p>
      {guide.before?.map(renderSection)}
      <ol className={guide.before ? "list spaced" : "list"}>
        {guide.steps.map((s, i) => (
          <li key={s.title}>
            <small>Step {i + 1}</small>
            <h2>{s.title}</h2>
            <p>{s.body}</p>
            {s.blocks && <GuideBlocks blocks={s.blocks} />}
          </li>
        ))}
      </ol>
      {guide.apps && (
        <>
          <h2 className="section">Try these</h2>
          <ul className="list">
            {guide.apps.map((a) => (
              <li key={a.name}>
                <h2>{a.name}</h2>
                {a.note && <p>{a.note}</p>}
                <CopyPrompt text={a.prompt} />
              </li>
            ))}
          </ul>
        </>
      )}
      {guide.after?.map(renderSection)}
      {guide.notes && (
        <ul className="notes">
          {guide.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
