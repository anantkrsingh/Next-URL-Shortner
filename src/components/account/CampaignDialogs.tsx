"use client";

import { useState, type FormEvent } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import FormDialog from "@/components/ui/form-dialog";
import { cn } from "@/lib/utils";
import { channelLimits, cleanChannels, type Campaign, type CampaignLink } from "@/lib/campaigns";
import CampaignSelect, { campaignInput } from "./CampaignSelect";

export type CampaignBody = { id?: string; name: string; description: string; channels: string[] };

function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
      {message}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Create / edit campaign                                              */
/* ------------------------------------------------------------------ */

export function CampaignDialog({
  open,
  campaign,
  suggestions,
  pending,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  /** Present when editing. */
  campaign?: Campaign;
  /** Channels the user has used before, offered while typing. */
  suggestions: string[];
  pending: boolean;
  error?: string;
  onClose: () => void;
  /** `then` says whether to continue straight into adding links. */
  onSave: (body: CampaignBody, then: "close" | "links") => void;
}) {
  const [channels, setChannels] = useState<string[]>(campaign?.channels ?? []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    onSave(
      {
        id: campaign?.id,
        name: String(data.get("name") ?? "").trim(),
        description: String(data.get("description") ?? "").trim(),
        channels,
      },
      submitter?.value === "links" ? "links" : "close",
    );
  }

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      busy={pending}
      onSubmit={submit}
      title={campaign ? "Edit campaign" : "Create campaign"}
      subtitle={campaign ? undefined : "Group the links you share for one event or launch and compare them."}
      footer={
        <>
          <Button size="sm" variant="outline" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          {campaign ? (
            <Button size="sm" type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          ) : (
            <>
              <Button size="sm" variant="outline" type="submit" value="close" disabled={pending}>
                Save, add links later
              </Button>
              <Button size="sm" type="submit" value="links" disabled={pending}>
                {pending ? "Saving…" : "Add links"}
              </Button>
            </>
          )}
        </>
      }
    >
      <Field
        label="Campaign name"
        htmlFor="campaign-name"
        required
        info="Shown in reports and sent to your site as utm_campaign. Renaming changes the tag for new clicks only."
      >
        <input
          id="campaign-name"
          name="name"
          required
          maxLength={100}
          defaultValue={campaign?.name}
          placeholder="e.g. Build Expo 2027"
          className={inputClass}
          autoFocus
        />
      </Field>

      <Field
        label="Description"
        htmlFor="campaign-description"
        optional
        info="A note for you and your team about this campaign's goal, dates or audience. It isn't added to links or shown to partners."
      >
        <textarea
          id="campaign-description"
          name="description"
          rows={2}
          maxLength={channelLimits.description}
          defaultValue={campaign?.description ?? ""}
          placeholder="e.g. Visitor registrations for the March expo at Hall 1–3"
          className={inputClass + " resize-y"}
        />
      </Field>

      <Field
        label="Channels"
        htmlFor="campaign-channels"
        optional
        info="Where you'll share this campaign's links, such as WhatsApp, Email or Print. They're offered as quick picks when you add a link, and the report compares them. Type a name and press Enter to create your own."
        hint="Type a channel and press Enter. You can add more later."
      >
        <Autocomplete
          id="campaign-channels"
          multiple
          freeSolo
          autoSelect
          filterSelectedOptions
          size="small"
          options={suggestions.filter((s) => !channels.some((c) => c.toLowerCase() === s.toLowerCase()))}
          value={channels}
          onChange={(_, value) => setChannels(cleanChannels(value) ?? channels)}
          slotProps={{
            chip: { size: "small" },
            listbox: { sx: { fontFamily: "inherit", fontSize: 14 } },
          }}
          sx={{ "& .MuiOutlinedInput-root": campaignInput }}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={channels.length ? "Add another" : "e.g. WhatsApp"}
              slotProps={{
                htmlInput: { ...params.inputProps, maxLength: channelLimits.length },
              }}
            />
          )}
        />
      </Field>

      <ErrorNote message={error} />
    </FormDialog>
  );
}

/* ------------------------------------------------------------------ */
/* Add / edit link                                                     */
/* ------------------------------------------------------------------ */

export function LinkDialog({
  open,
  campaign,
  campaigns,
  links,
  editing,
  domains,
  defaultHost,
  pending,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  campaign: Campaign;
  campaigns: Campaign[];
  links: CampaignLink[];
  /** Present when editing a link already in this campaign. */
  editing?: CampaignLink;
  domains: { id: string; hostname: string }[];
  /** Hostname of the default short domain, e.g. tinyur.in. */
  defaultHost: string;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSave: (body: Record<string, unknown>) => void;
}) {
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [pickedId, setPickedId] = useState("");
  const [localError, setLocalError] = useState("");
  const others = links.filter((l) => l.campaignId !== campaign.id);
  const picked = others.find((l) => l.id === pickedId);
  const link = editing ?? (mode === "existing" ? picked : undefined);
  const campaignName = (id: string | null) => campaigns.find((c) => c.id === id)?.name;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && mode === "existing" && !picked) {
      setLocalError("Choose one of your links.");
      return;
    }
    setLocalError("");
    onSave({
      ...Object.fromEntries(new FormData(event.currentTarget)),
      id: link?.id,
      campaignId: campaign.id,
    });
  }

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      busy={pending}
      onSubmit={submit}
      maxWidth="md"
      title={editing ? "Edit link" : "Add link"}
      subtitle={
        <>
          Campaign: <span className="font-semibold text-neutral-900">{campaign.name}</span>
        </>
      }
      footer={
        <>
          <Button size="sm" variant="outline" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" disabled={pending}>
            {pending ? "Saving…" : editing ? "Save link" : "Add link"}
          </Button>
        </>
      }
    >
      {!editing && (
        <div role="radiogroup" aria-label="Link source" className="flex flex-wrap gap-x-6 gap-y-2">
          {(
            [
              ["new", "Create a new link"],
              ["existing", "Select an existing link"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="radio"
                name="source"
                value={value}
                checked={mode === value}
                onChange={() => {
                  setMode(value);
                  setLocalError("");
                }}
                className="size-4 accent-[#2c5ff6]"
              />
              {label}
            </label>
          ))}
        </div>
      )}

      {!editing && mode === "existing" && (
        <Field
          label="Your link"
          htmlFor="existing-link"
          required
          info="Move a short link you already have into this campaign. Its short URL stays the same, so printed QR codes keep working."
        >
          <Autocomplete
            id="existing-link"
            size="small"
            options={others}
            value={picked ?? null}
            onChange={(_, value) => {
              setPickedId(value?.id ?? "");
              setLocalError("");
            }}
            getOptionLabel={(l) => l.shortUrl}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            noOptionsText="No other links yet"
            renderOption={(props, l) => {
              const { key, ...rest } = props;
              const name = campaignName(l.campaignId);
              return (
                <li key={key} {...rest}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{l.shortUrl}</span>
                    <span className="block truncate text-xs text-neutral-500">
                      {name ? "In " + name : "Not in a campaign"} · {l.originalUrl}
                    </span>
                  </span>
                </li>
              );
            }}
            sx={{ "& .MuiOutlinedInput-root": campaignInput }}
            slotProps={{ listbox: { sx: { fontFamily: "inherit", fontSize: 14 } } }}
            renderInput={(params) => <TextField {...params} placeholder="Search your links" />}
          />
        </Field>
      )}

      {(mode === "new" || link) && (
        <LinkFields
          key={link?.id ?? "new"}
          link={link}
          campaign={campaign}
          domains={domains}
          defaultHost={defaultHost}
          moving={!!link?.campaignId && link.campaignId !== campaign.id}
        />
      )}

      <ErrorNote message={localError || error} />
    </FormDialog>
  );
}

function LinkFields({
  link,
  campaign,
  domains,
  defaultHost,
  moving,
}: {
  link?: CampaignLink;
  campaign: Campaign;
  domains: { id: string; hostname: string }[];
  defaultHost: string;
  moving: boolean;
}) {
  const [channel, setChannel] = useState(link?.channel ?? "");

  return (
    <>
      {link && (
        <p className="rounded-lg bg-neutral-50 px-3 py-2 text-neutral-600">
          Saving keeps the short URL and updates future visits. Earlier clicks stay with their original
          campaign and labels.
          {moving && " Moving this link revokes its existing partner invitations."}
        </p>
      )}

      <Field
        label="Destination URL"
        htmlFor="link-destination"
        required
        info="Where visitors land. TinyUR adds utm_source, utm_medium and utm_campaign to it automatically."
      >
        <input
          id="link-destination"
          type="url"
          name="originalUrl"
          required
          defaultValue={link?.originalUrl ?? ""}
          placeholder="https://example.com/register"
          className={inputClass}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Channel"
          htmlFor="link-channel"
          info="Where you share this link, such as WhatsApp, Email, Instagram or Print. Pick one of the campaign's channels below or type a new one; a new one is added to the campaign. Sent as utm_source and used to compare channels in the report."
        >
          <input
            id="link-channel"
            name="channel"
            maxLength={100}
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            placeholder="e.g. WhatsApp, Email, Print"
            className={inputClass}
          />
          {campaign.channels.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1" role="group" aria-label="This campaign's channels">
              {campaign.channels.map((name) => {
                const active = channel.trim().toLowerCase() === name.toLowerCase();
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setChannel(name)}
                    className={
                      "rounded-full border px-2 py-0.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#2c5ff6] " +
                      (active
                        ? "border-[#2c5ff6] bg-blue-50 text-[#1f4cdb]"
                        : "border-neutral-300 text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50")
                    }
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}
        </Field>
        <Field
          label="Partner / exhibitor"
          htmlFor="link-partner"
          info="The exhibitor, sponsor or affiliate this link belongs to. You can later share this link's analytics with them."
        >
          <input
            id="link-partner"
            name="partner"
            maxLength={100}
            defaultValue={link?.partner ?? ""}
            placeholder="e.g. Kaveri Tiles"
            className={inputClass}
          />
        </Field>
        <Field
          label="QR placement"
          htmlFor="link-placement"
          className="sm:col-span-2"
          info="Where the printed QR code for this link is placed, such as Hall A entrance. Filling this in tags visits as utm_medium=qr."
        >
          <input
            id="link-placement"
            name="placement"
            maxLength={100}
            defaultValue={link?.placement ?? ""}
            placeholder="e.g. Hall A entrance"
            className={inputClass}
          />
        </Field>
      </div>

      {/* Domain, prefix and alias form the short URL, so they can only be set when creating. */}
      {!link && (
        <div className={cn("grid gap-4", domains.length > 0 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          {domains.length > 0 && (
            <Field
              label="Domain"
              htmlFor="link-domain"
              info="The domain the short link uses: TinyUR's own or one of your verified branded domains. It can't be changed after the link is created."
            >
              <CampaignSelect
                labelledBy="link-domain-label"
                className="grid min-w-0"
                name="domainId"
                options={[["", defaultHost], ...domains.map((d): [string, string] => [d.id, d.hostname])]}
              />
            </Field>
          )}
          <Field
            label="Prefix"
            htmlFor="link-prefix"
            optional
            info="Groups links under a readable path, such as tinyur.in/expo/reg-poster. 2–20 letters, numbers, hyphens or underscores."
          >
            <input
              id="link-prefix"
              name="prefix"
              minLength={2}
              maxLength={20}
              pattern="[A-Za-z0-9_\-]+"
              title="Letters, numbers, hyphens or underscores"
              placeholder="e.g. expo"
              className={inputClass}
            />
          </Field>
          <Field
            label="Alias"
            htmlFor="link-alias"
            optional
            info="The readable end of the short link, such as reg-poster in tinyur.in/expo/reg-poster. Letters, numbers, hyphens or underscores: 2–30 characters with a prefix, 3–50 without. Leave it blank for a random code. It can't be changed later."
          >
            <input
              id="link-alias"
              name="alias"
              minLength={2}
              maxLength={50}
              pattern="[A-Za-z0-9_\-]+"
              title="Letters, numbers, hyphens or underscores"
              placeholder="e.g. reg-poster"
              className={inputClass}
            />
          </Field>
        </div>
      )}
    </>
  );
}
