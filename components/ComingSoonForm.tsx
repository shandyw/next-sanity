'use client';

import { useState } from 'react';

export function ComingSoonForm({ returnTo }: { returnTo: string }) {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  return (
    <form
      className="coming-soon__form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending) return;
        const form = event.currentTarget;
        setPending(true);
        setError('');
        try {
          const response = await fetch('/api/coming-soon/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: new FormData(form).get('password'), returnTo }),
            cache: 'no-store',
          });
          const result = await response.json();
          if (!response.ok) {
            setError(result.error || 'Please try again.');
            form.querySelector('input')?.focus();
          } else {
            // A full navigation clears prefetched RSC content from before login.
            window.location.assign(result.redirect);
          }
        } catch {
          setError('Unable to connect. Please try again.');
        } finally {
          setPending(false);
        }
      }}
      aria-busy={pending}
    >
      <label htmlFor="site-password">Site password</label>
      <div className="coming-soon__password">
        <input
          id="site-password"
          name="password"
          type={visible ? 'text' : 'password'}
          required
          autoComplete="current-password"
          maxLength={512}
          aria-describedby="password-error"
          aria-invalid={error ? true : undefined}
        />
        <button
          type="button"
          aria-controls="site-password"
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible(!visible)}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      <p id="password-error" className="coming-soon__error" role="alert" aria-atomic="true">
        {error}
      </p>
      <button className="btn btn-accent btn-lg" type="submit" disabled={pending}>
        Enter Site
      </button>
    </form>
  );
}
