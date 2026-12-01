export function Wordmark({ href }: { href?: string }) {
  if (href) {
    return (
      <a className="wordmark" href={href} aria-label="CurvyGirlReviews home">
        CurvyGirl Reviews
      </a>
    );
  }
  return <span className="wordmark">CurvyGirl Reviews</span>;
}
