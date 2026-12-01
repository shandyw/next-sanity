import Link from 'next/link';
import type { DocumentContent } from '@/lib/types';

export function GuideLinks({
  guides,
  title = 'Related style and fit guides',
}: {
  guides: DocumentContent[];
  title?: string;
}) {
  return guides.length ? (
    <section className="article-body">
      <h2>{title}</h2>
      <ul>
        {guides.map((guide) => (
          <li key={guide._id}>
            <Link className="text-link" href={`/blog/${encodeURIComponent(guide.slug)}`}>
              {guide.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
}
