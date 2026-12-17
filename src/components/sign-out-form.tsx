"use client";

/**
 * The game account signs out through a server action the worker cannot tell
 * from any other, so the page tells it to drop cached signed-in pages
 * (`forgetPrivate`, public/sw.js).
 */
export function forgetSignedInPages() {
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "forget-private" });
  } catch {
    /* no service worker: nothing cached */
  }
}

/** The sign-out form: the server action still works without JavaScript. */
export function SignOutForm({
  action,
  className,
  children,
}: {
  action: (data: FormData) => void | Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} onSubmit={forgetSignedInPages} className={className}>
      {children}
    </form>
  );
}
