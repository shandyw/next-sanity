import { getPageMetadata } from '@/lib/metadata';
import { indexingAllowed, siteUrl } from '@/lib/seo';
import { siteStructuredData } from '@/lib/structured-data';
import { JsonLd } from '@/components/JsonLd';
import { AmazonClickTracking } from '@/components/AmazonClickTracking';
import { draftMode } from 'next/headers';
import { VisualEditing } from 'next-sanity/visual-editing';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { SocialTab } from '@/components/SocialTab';
import { SocialLinks } from '@/components/SocialLinks';
import { Dialogs } from '@/components/Dialogs';
import { LeadModal } from '@/components/LeadModal';
import { ContentImage } from '@/components/ContentImage';
import { getSettings, demoEnabled, getPublicGuides } from '@/lib/content';
import { getPublishedSaveableIds } from '@/lib/looks';
import { connection } from 'next/server';
import { prelaunchEnabled } from '@/lib/prelaunch';
import { comingSoonEnabled } from '@/lib/coming-soon';
export async function generateMetadata() {
  const settings = await getSettings();
  const defaults = await getPageMetadata('', '', '/');
  return {
    title: {
      default: settings.defaultSeo?.title || 'CurvyGirlReviews',
      template:
        settings.titleTemplate?.split('%s').length === 2
          ? settings.titleTemplate
          : '%s | CurvyGirlReviews',
    },
    description: defaults.description,
    robots: defaults.robots,
    openGraph: defaults.openGraph,
    twitter: defaults.twitter,
  };
}
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (comingSoonEnabled()) await connection();
  const [settings, saveableIds, guides] = await Promise.all([
    getSettings(),
    getPublishedSaveableIds(),
    getPublicGuides(),
  ]);
  const preview = (await draftMode()).isEnabled;
  const root = siteUrl();
  return (
    <>
      {root && indexingAllowed() && !preview && <JsonLd data={siteStructuredData(root)} />}
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header
        hasGuides={prelaunchEnabled() || guides.length > 0}
        saveableIds={saveableIds}
        mobileSocials={<SocialLinks settings={settings} className="social-links--mobile-nav" />}
      />
      <SocialTab settings={settings} />
      {preview && (
        <aside className="preview-notice">
          Draft preview · <a href="/api/draft/disable">Exit preview</a>
        </aside>
      )}
      {prelaunchEnabled() && (
        <aside className="preview-notice">
          Pre-launch testing: records labeled [TEST] contain synthetic fit notes and illustrative
          images. They are not genuine reviews or product recommendations.
        </aside>
      )}
      {children}
      {demoEnabled && (
        <aside className="demo-notice">
          Design preview: sample reviews and placeholder photography.
        </aside>
      )}
      <AmazonClickTracking
        enabled={settings.amazonAssociates?.clickEventsEnabled === true && !preview}
      />
      <Footer
        demo={demoEnabled}
        settings={settings}
        hasGuides={prelaunchEnabled() || guides.length > 0}
      />
      <Dialogs settings={settings} />
      {settings.leadModal?.enabled && settings.leadModal.image && !preview && (
        <LeadModal
          content={settings.leadModal}
          image={<ContentImage image={settings.leadModal.image} width={800} height={1000} />}
        />
      )}
      {preview && <VisualEditing />}
    </>
  );
}
