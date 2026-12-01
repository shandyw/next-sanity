import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ComingSoonForm } from '@/components/ComingSoonForm';
import { Wordmark } from '@/components/Wordmark';
import { comingSoonEnabled, safeReturnTo, SESSION_COOKIE, validSession } from '@/lib/coming-soon';

export const metadata: Metadata = {
  title: 'Coming Soon',
  robots: { index: false, follow: false },
};

export default async function ComingSoon({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const returnTo = safeReturnTo((await searchParams).returnTo);
  if (!comingSoonEnabled() || validSession((await cookies()).get(SESSION_COOKIE)?.value))
    redirect(returnTo);
  return (
    <main id="main" className="coming-soon">
      <div className="coming-soon__content">
        <Wordmark />
        <p className="coming-soon__tagline">
          Real curves, <span className="editorial-hero__emphasis">unfiltered reviews</span>
        </p>
        <h1>Coming Soon.</h1>
        <ComingSoonForm returnTo={returnTo} />
      </div>
    </main>
  );
}
