import { ExtendMessages } from "@/i18n/provider";
import type { messagesPage } from "@/i18n/translations";
import { ReportErrorForm } from "./report-error-form";

/**
 * `path`: the page without the locale (`/heroes/layla`); `messages`: given by
 * the page.
 */
export function ReportError({ path, messages, className }: { path: string; messages: ReturnType<typeof messagesPage>; className?: string }) {
  return (
    <ExtendMessages messages={messages}>
      <ReportErrorForm path={path} className={className} />
    </ExtendMessages>
  );
}
