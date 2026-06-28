import * as React from "react";

// Minimal shadcn-style primitives. Hand-rolled (no CLI dependency) and kept
// small for solo maintainability. Styling favors high contrast and large tap
// targets for shop-floor tablet use.

function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function Button({
  className,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
}) {
  const variants = {
    primary: "bg-[var(--accent)] text-white hover:opacity-90",
    secondary: "bg-[var(--surface-2)] text-[var(--foreground)] border border-[var(--border)] hover:bg-[var(--surface)]",
    danger: "bg-[var(--danger)] text-white hover:opacity-90",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md px-5 py-3 text-base font-semibold",
        "min-h-12 transition disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-base",
        "text-[var(--foreground)] placeholder:text-[var(--muted)]",
        "focus:outline-none focus:ring-2 focus:ring-[var(--accent)]",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("block text-sm font-medium text-[var(--muted)] mb-1.5", className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "success" | "danger" | "warning" | "accent";
}) {
  const tones = {
    neutral: "bg-[var(--surface-2)] text-[var(--muted)] border-[var(--border)]",
    success: "bg-[var(--success)]/15 text-[var(--success)] border-[var(--success)]/40",
    danger: "bg-[var(--danger)]/15 text-[var(--danger)] border-[var(--danger)]/40",
    warning: "bg-[var(--warning)]/15 text-[var(--warning)] border-[var(--warning)]/40",
    accent: "bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/40",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
