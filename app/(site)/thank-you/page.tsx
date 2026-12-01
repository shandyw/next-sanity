import { getPageMetadata } from '@/lib/metadata';
import { EditorialHero } from '@/components/EditorialHero';

export async function generateMetadata() {
  return getPageMetadata('Thank You!', 'Newsletter signup confirmation.', '/thank-you', true);
}

export default function ThankYou() {
  return (
    <main id="main">
      <EditorialHero
        title="Thank You!"
        intro="You will be the first to know when I add something to my closet. Stay tuned..."
        cta={{ label: 'Read Reviews', href: '/reviews' }}
      />
    </main>
  );
}
