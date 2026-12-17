"use client";

import { FIELD, LABEL } from "@/components/bot/dashboard-ui";
import { cn } from "@/lib/utils";

/** Controls shared by the settings form's sections. */

export type Choice = { id: string; name: string };
export type Notify = (kind: "ok" | "error", text: string) => void;

export async function send(url: string, method: "PUT" | "POST", body: unknown): Promise<Response | null> {
  try {
    return await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
    });
  } catch {
    return null;
  }
}

export function Select({
  id,
  label,
  labelClass,
  value,
  disabled,
  onChange,
  children,
}: {
  id: string;
  label: string;
  labelClass?: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={cn(LABEL, labelClass)}>
        {label}
      </label>
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={cn(FIELD, "mt-1.5")}>
        {children}
      </select>
    </div>
  );
}

/** `prefix`: `#` for channels, `@` for roles, none for categories. */
export const channelOptions = (channels: Choice[], none: string, prefix = "#") => (
  <>
    <option value="">{none}</option>
    {channels.map((c) => (
      <option key={c.id} value={c.id}>
        {prefix}
        {c.name}
      </option>
    ))}
  </>
);
