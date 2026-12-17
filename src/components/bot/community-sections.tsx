"use client";

import { CalendarRange, Crown, LifeBuoy, ListOrdered, MessagesSquare, Sparkles, Swords, Target, Trophy, UserRoundPlus, Users } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { HELP, Notice, SECONDARY, Section, Toggle, type SectionState } from "@/components/bot/dashboard-ui";
import { channelOptions, Select, send, type Choice, type Notify } from "@/components/bot/form-controls";
import { useT } from "@/i18n/provider";
import { EVENT_FIELDS, type EventField, type SettingsInput } from "@/lib/bot/settings";
import { cn } from "@/lib/utils";

/**
 * The community parts of a server's settings form: tickets, `/lfg`, the
 * welcome role pickers, patch threads, the community events, levels and
 * the weekly recap. Saved with the rest of the form; the "post the panel"
 * buttons go through `/api/discord/guilds/<id>/panel`.
 */

export type CommunityValue = Required<Pick<SettingsInput, "tickets" | "lfg" | "onboarding" | "patchThreads" | "communityEvents" | "levels">> & {
  weeklyRecapChannelId: string | null;
};

type Translate = ReturnType<typeof useT>;

const K = "pages.botUI.community";

const EVENTS: { field: EventField; key: string; icon: typeof Trophy }[] = [
  { field: "predictionsChannelId", key: "predictions", icon: Target },
  { field: "weeklyChampionsChannelId", key: "champions", icon: Crown },
  { field: "tierVoteChannelId", key: "tierVote", icon: ListOrdered },
  { field: "weeklyChallengeChannelId", key: "challenge", icon: Swords },
];

/** The index entries of these sections, with their state. */
export function communitySections(t: Translate, value: CommunityValue): { id: string; title: string; state: SectionState }[] {
  const on: SectionState = { kind: "on", text: t("pages.botUI.statusOn") };
  const off: SectionState = { kind: "off", text: t("pages.botUI.statusOff") };
  const attention: SectionState = { kind: "attention", text: t("pages.botUI.statusAttention") };
  const tickets = value.tickets;
  const lfgOn = Boolean(value.lfg.channelId || value.lfg.voiceCategoryId);
  return [
    {
      id: "tickets",
      title: t(`${K}.ticketsTitle`),
      state: Boolean(tickets.staffRoleId) !== Boolean(tickets.categoryId) ? attention : tickets.staffRoleId ? on : off,
    },
    { id: "lfg", title: t(`${K}.lfgTitle`), state: lfgOn ? on : off },
    { id: "welcome", title: t(`${K}.welcomeTitle`), state: value.onboarding.channelId || value.onboarding.dm ? on : off },
    { id: "patch-threads", title: t(`${K}.patchTitle`), state: value.patchThreads.off ? off : on },
    ...EVENTS.map((e) => ({ id: e.key, title: t(`${K}.${e.key}Title`), state: value.communityEvents[e.field] ? on : off })),
    { id: "levels", title: t(`${K}.levelsTitle`), state: value.levels.on ? on : off },
    { id: "recap", title: t(`${K}.recapTitle`), state: value.weeklyRecapChannelId ? on : off },
  ];
}

/** Posts a panel in the chosen channel, with what is saved. */
function PanelAction({
  guildId,
  kind,
  channels,
  label,
  notify,
  extra,
}: {
  guildId: string;
  kind: "tickets" | "onboarding";
  channels: Choice[];
  label: string;
  notify: Notify;
  extra?: (categories: boolean, set: (v: boolean) => void) => ReactNode;
}) {
  const t = useT();
  const ids = useId();
  const [channelId, setChannelId] = useState("");
  const [categories, setCategories] = useState(true);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const response = await send(`/api/discord/guilds/${guildId}/panel`, "POST", { kind, channelId, categories });
    const ok = response?.ok && ((await response.json().catch(() => null)) as { ok?: boolean } | null)?.ok;
    setBusy(false);
    notify(ok ? "ok" : "error", ok ? t(`${K}.panelPosted`) : t(`${K}.panelFailed`));
  };
  return (
    <div className="mt-5 space-y-3 border-t border-night-700 pt-5">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <Select id={`${ids}-panel`} label={t(`${K}.panelChannel`)} value={channelId} onChange={setChannelId}>
          {channelOptions(channels, t(`${K}.pickChannel`))}
        </Select>
        <button type="button" onClick={run} disabled={busy || !channelId} className={cn(SECONDARY, "w-full whitespace-nowrap md:w-auto")}>
          <Sparkles aria-hidden className="size-4" />
          {busy ? t(`${K}.posting`) : label}
        </button>
      </div>
      {extra?.(categories, setCategories)}
      <p className={HELP}>{t(`${K}.panelHelp`)}</p>
    </div>
  );
}

export function CommunitySections({
  guildId,
  value,
  onChange,
  channels,
  textChannels,
  categories,
  roles,
  notify,
}: {
  guildId: string;
  value: CommunityValue;
  onChange: (patch: Partial<CommunityValue>) => void;
  channels: Choice[];
  /** Plain text channels: a patch thread needs one. */
  textChannels: Choice[];
  categories: Choice[];
  roles: Choice[];
  notify: Notify;
}) {
  const t = useT();
  const ids = useId();
  const states = new Map(communitySections(t, value).map((s) => [s.id, s]));
  const head = (id: string) => ({ id, title: states.get(id)!.title, state: states.get(id)!.state });
  const { tickets, lfg, onboarding, patchThreads, levels } = value;
  const noCategories = !categories.length ? <Notice tone="warning">{t(`${K}.noCategories`)}</Notice> : null;

  return (
    <>
      <Section {...head("tickets")} icon={LifeBuoy} lead={t(`${K}.ticketsLead`)}>
        {noCategories}
        <div className="grid gap-5 md:grid-cols-2">
          <Select
            id={`${ids}-staff`}
            label={t(`${K}.staffRole`)}
            value={tickets.staffRoleId ?? ""}
            onChange={(id) => onChange({ tickets: { ...tickets, staffRoleId: id || null } })}
          >
            {channelOptions(roles, t("pages.botUI.noRole"), "@")}
          </Select>
          <Select
            id={`${ids}-ticket-category`}
            label={t(`${K}.ticketCategory`)}
            value={tickets.categoryId ?? ""}
            onChange={(id) => onChange({ tickets: { ...tickets, categoryId: id || null } })}
          >
            {channelOptions(categories, t(`${K}.noCategory`), "")}
          </Select>
          <Select
            id={`${ids}-ticket-log`}
            label={t(`${K}.ticketLog`)}
            value={tickets.logChannelId ?? ""}
            onChange={(id) => onChange({ tickets: { ...tickets, logChannelId: id || null } })}
          >
            {channelOptions(channels, t("pages.botUI.off"))}
          </Select>
          <div className="flex items-end">
            <Toggle checked={tickets.dmTranscript} onChange={(dmTranscript) => onChange({ tickets: { ...tickets, dmTranscript } })}>
              {t(`${K}.ticketDm`)}
            </Toggle>
          </div>
        </div>
        {Boolean(tickets.staffRoleId) !== Boolean(tickets.categoryId) ? (
          <div className="mt-4">
            <Notice tone="error">{t(`${K}.ticketsIncomplete`)}</Notice>
          </div>
        ) : null}
        <p className={cn(HELP, "mt-3")}>{t(`${K}.ticketsHelp`)}</p>
        <PanelAction
          guildId={guildId}
          kind="tickets"
          channels={channels}
          label={t(`${K}.postTicketPanel`)}
          notify={notify}
          extra={(on, set) => (
            <Toggle checked={on} onChange={set}>
              {t(`${K}.panelCategories`)}
            </Toggle>
          )}
        />
      </Section>

      <Section {...head("lfg")} icon={Users} lead={t(`${K}.lfgLead`)}>
        {noCategories}
        <div className="grid gap-5 md:grid-cols-2">
          <Select id={`${ids}-lfg`} label={t(`${K}.lfgChannel`)} value={lfg.channelId ?? ""} onChange={(id) => onChange({ lfg: { ...lfg, channelId: id || null } })}>
            {channelOptions(channels, t(`${K}.lfgAnyChannel`))}
          </Select>
          <Select
            id={`${ids}-lfg-voice`}
            label={t(`${K}.lfgVoice`)}
            value={lfg.voiceCategoryId ?? ""}
            onChange={(id) => onChange({ lfg: { ...lfg, voiceCategoryId: id || null } })}
          >
            {channelOptions(categories, t(`${K}.lfgNoVoice`), "")}
          </Select>
        </div>
        <p className={cn(HELP, "mt-3")}>{t(`${K}.lfgHelp`)}</p>
      </Section>

      <Section {...head("welcome")} icon={UserRoundPlus} lead={t(`${K}.welcomeLead`)}>
        <div className="grid gap-5 md:grid-cols-2">
          <Select
            id={`${ids}-welcome`}
            label={t(`${K}.welcomeChannel`)}
            value={onboarding.channelId ?? ""}
            onChange={(id) => onChange({ onboarding: { ...onboarding, channelId: id || null } })}
          >
            {channelOptions(channels, t("pages.botUI.off"))}
          </Select>
          <div className="flex items-end">
            <Toggle checked={onboarding.dm} disabled={Boolean(onboarding.channelId)} onChange={(dm) => onChange({ onboarding: { ...onboarding, dm } })}>
              {t(`${K}.welcomeDm`)}
            </Toggle>
          </div>
        </div>
        <p className={cn(HELP, "mt-3")}>{t(`${K}.welcomeHelp`)}</p>
        <PanelAction guildId={guildId} kind="onboarding" channels={channels} label={t(`${K}.postRolePickers`)} notify={notify} />
      </Section>

      <Section {...head("patch-threads")} icon={MessagesSquare} lead={t(`${K}.patchLead`)}>
        <div className="max-w-md space-y-2">
          <Select
            id={`${ids}-patch`}
            label={t(`${K}.patchWhere`)}
            value={patchThreads.off ? "off" : (patchThreads.channelId ?? "announcement")}
            onChange={(id) => onChange({ patchThreads: { off: id === "off", channelId: id === "off" || id === "announcement" ? null : id } })}
          >
            <option value="off">{t(`${K}.patchOff`)}</option>
            <option value="announcement">{t(`${K}.patchOnAnnouncement`)}</option>
            {textChannels.map((c) => (
              <option key={c.id} value={c.id}>
                #{c.name}
              </option>
            ))}
          </Select>
          <p className={HELP}>{t(`${K}.patchHelp`)}</p>
        </div>
      </Section>

      {EVENTS.map((e) => (
        <Section key={e.key} {...head(e.key)} icon={e.icon} lead={t(`${K}.${e.key}Lead`)}>
          <div className="max-w-md space-y-2">
            <Select
              id={`${ids}-${e.key}`}
              label={t(`${K}.eventChannel`)}
              value={value.communityEvents[e.field] ?? ""}
              onChange={(id) => onChange({ communityEvents: { ...value.communityEvents, [e.field]: id || null } })}
            >
              {channelOptions(channels, t("pages.botUI.off"))}
            </Select>
            {e.key === "challenge" ? <p className={HELP}>{t(`${K}.challengeHelp`)}</p> : null}
          </div>
        </Section>
      ))}

      <Section {...head("levels")} icon={Trophy} lead={t(`${K}.levelsLead`)}>
        <div className="space-y-3">
          <Toggle checked={levels.on} onChange={(on) => onChange({ levels: { ...levels, on } })}>
            {t(`${K}.levelsOn`)}
          </Toggle>
          <div className="max-w-md">
            <Select
              id={`${ids}-level-up`}
              label={t(`${K}.levelUpChannel`)}
              value={levels.channelId ?? ""}
              disabled={!levels.on}
              onChange={(id) => onChange({ levels: { ...levels, channelId: id || null } })}
            >
              {channelOptions(channels, t(`${K}.levelUpNone`))}
            </Select>
          </div>
          <Toggle checked={levels.streakReminders} onChange={(streakReminders) => onChange({ levels: { ...levels, streakReminders } })}>
            {t(`${K}.streakReminders`)}
          </Toggle>
        </div>
      </Section>

      <Section {...head("recap")} icon={CalendarRange} lead={t(`${K}.recapLead`)}>
        <div className="max-w-md">
          <Select id={`${ids}-recap`} label={t(`${K}.eventChannel`)} value={value.weeklyRecapChannelId ?? ""} onChange={(id) => onChange({ weeklyRecapChannelId: id || null })}>
            {channelOptions(channels, t("pages.botUI.off"))}
          </Select>
        </div>
      </Section>
    </>
  );
}

/** The form's value of these sections, from what the server has. */
export const communityInput = (view: {
  tickets: CommunityValue["tickets"];
  lfg: CommunityValue["lfg"];
  onboarding: CommunityValue["onboarding"];
  patchThreads: CommunityValue["patchThreads"];
  communityEvents: CommunityValue["communityEvents"];
  levels: CommunityValue["levels"];
  weeklyRecapChannelId: string | null;
}): CommunityValue => ({
  tickets: { ...view.tickets },
  lfg: { ...view.lfg },
  onboarding: { ...view.onboarding },
  patchThreads: { ...view.patchThreads },
  communityEvents: Object.fromEntries(EVENT_FIELDS.map((f) => [f, view.communityEvents[f]])) as CommunityValue["communityEvents"],
  levels: { ...view.levels },
  weeklyRecapChannelId: view.weeklyRecapChannelId,
});
