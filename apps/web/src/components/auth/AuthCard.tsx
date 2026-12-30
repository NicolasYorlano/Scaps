import type { ReactNode } from 'react';

/** La pantalla de /login, /registro, /recuperar y /restablecer: una card angosta al centro, con su título. */
export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center bg-scaps-canvas px-6 py-12 lg:px-12">
      <div className="w-full max-w-110 rounded-scaps border border-scaps-border bg-scaps-card p-6 sm:p-8">
        <h1 className="font-display text-heading text-scaps-text">{title}</h1>
        {children}
      </div>
    </main>
  );
}
