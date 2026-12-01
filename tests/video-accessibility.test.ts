import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Video } from '../components/Video';

test('review media exposes its contextual title, real captions and readable transcript', () => {
  const html = renderToStaticMarkup(
    createElement(Video, {
      url: '/videos/review.mp4',
      title: 'Mannequin demonstration: dress',
      captions: '/captions/review.vtt',
      transcript: 'Actual spoken observations.',
    }),
  );
  assert.match(html, /aria-label="Mannequin demonstration: dress"/);
  assert.match(html, /kind="captions"/);
  assert.match(html, /src="\/captions\/review.vtt"/);
  assert.match(html, /Actual spoken observations/);
  assert.match(html, /preload="metadata"/);
});

test('missing or unsafe caption paths are not presented as working caption tracks', () => {
  for (const captions of [
    undefined,
    '//external.test/captions.vtt',
    'https://external.test/captions.vtt',
    '/captions/not-a-vtt.txt',
  ]) {
    const html = renderToStaticMarkup(
      createElement(Video, { url: '/videos/review.mp4', captions }),
    );
    assert.doesNotMatch(html, /<track/);
  }
  const html = renderToStaticMarkup(
    createElement(Video, { url: 'https://youtu.be/M7lc1UVf-VE', title: 'Clothing details' }),
  );
  assert.match(html, /title="Clothing details"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /youtube-nocookie.com/);
});
