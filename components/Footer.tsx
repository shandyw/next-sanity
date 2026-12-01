import { AffiliateDisclosure } from './AffiliateDisclosure';
import { associatesActive } from '@/lib/amazon';
import { SubmissionForm } from './SubmissionForm';
import { SocialLinks } from './SocialLinks';
import type { Settings } from '@/lib/types';
export function Footer({
  demo,
  settings,
  hasGuides = false,
}: {
  demo: boolean;
  settings: Settings;
  hasGuides?: boolean;
}) {
  return (
    <footer className="site-footer">
      <div className="container footer-bar">
        <h2>
          <a className="wordmark wordmark--footer" href="/" aria-label="CurvyGirlReviews home">
            CurvyGirl Reviews
          </a>
        </h2>
        <div>
          <ul className="footer-bar__links">
            <li>
              <a href="/reviews/">Reviews</a>
            </li>

            <li>
              <a href="/shop">Shop the Looks</a>
            </li>
            <li>
              <a href="/shop/closet">My Closet</a>
            </li>
            <li>
              <a href="/about">About</a>
            </li>
            {hasGuides && (
              <li>
                <a href="/blog">Style & Fit Guides</a>
              </li>
            )}
            <li>
              <a href="/support">Support the Reviews</a>
            </li>
            <li>
              <a href="/wishlist">Saved Items</a>
            </li>
            {settings.leadModal?.enabled && settings.leadModal.image && (
              <li>
                <button
                  type="button"
                  data-open-lead
                  aria-haspopup="dialog"
                  aria-controls="leadDialog"
                >
                  Get updates
                </button>
              </li>
            )}
            <li>
              <a
                href="#contactDialog"
                data-open-contact
                aria-haspopup="dialog"
                aria-controls="contactDialog"
              >
                Contact
              </a>
            </li>
          </ul>
        </div>
        <div>
          <p className="footer-pitch">
            Get new reviews, outfit finds, and honest takes in your inbox.
          </p>
          <SubmissionForm kind="newsletter" />
          <SocialLinks settings={settings} className="footer-socials" />
        </div>
      </div>

      <div className="container">
        <AffiliateDisclosure active={associatesActive(settings)} />
      </div>
      <div className="container">
        <div className="body-sm footer-bottom">
          <p>&copy; {new Date().getFullYear()} CurvyGirlReviews.</p>
          <p>
            <a href="/privacy/">Privacy</a>&nbsp;&nbsp;|&nbsp;&nbsp;
            <a href="/disclosures">Disclosures</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
