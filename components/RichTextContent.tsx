import { PortableText } from '@portabletext/react';
import type { PortableTextBlock } from '@portabletext/types';
import type { ContentPhoto, Settings } from '@/lib/types';
import { EditorialLink } from './EditorialLink';
import { ContentImage } from './ContentImage';
import type { Experience } from '@/lib/amazon';

export function RichTextContent({
  value,
  settings,
  sourceId,
  experience = 'curated',
}: {
  value?: PortableTextBlock[];
  settings: Settings;
  sourceId: string;
  experience?: Experience;
}) {
  return value?.length ? (
    <PortableText
      value={value}
      components={{
        types: {
          image: ({ value: image }: { value: ContentPhoto }) => (
            <ContentImage image={image} width={760} height={570} />
          ),
        },
        marks: {
          link: ({ value: link, children }) => (
            <EditorialLink
              href={link?.href}
              affiliate={link?.affiliate === true}
              affiliateHref={link?.affiliateUrl}
              shortVerified={link?.shortLinkVerified === true}
              settings={settings}
              sourceId={sourceId}
              placement="guide"
              experience={experience}
            >
              {children}
            </EditorialLink>
          ),
        },
      }}
    />
  ) : null;
}
