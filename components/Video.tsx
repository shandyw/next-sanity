import { safeVideoUrl, youtubeEmbedUrl } from '@/lib/urls';
export function Video({
  url,
  transcript,
  captions,
  title = 'Fashion review video',
}: {
  url: string;
  transcript?: string;
  captions?: string;
  title?: string;
}) {
  const safe = safeVideoUrl(url);
  if (!safe) return null;
  const youtube = youtubeEmbedUrl(safe);
  return (
    <div className="video-player">
      {youtube ? (
        <iframe
          title={title}
          src={youtube}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <video controls playsInline preload="metadata" src={safe} aria-label={title}>
          {captions && /^\/(?!\/)[\w/.-]+\.vtt$/.test(captions) && (
            <track kind="captions" src={captions} srcLang="en" label="English" default />
          )}
        </video>
      )}
      {transcript && (
        <details className="review-detail__video-transcript">
          <summary>Read transcript</summary>
          <p>{transcript}</p>
        </details>
      )}
    </div>
  );
}
