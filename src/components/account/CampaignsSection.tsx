"use client";

import Link from "next/link";
import { useState } from "react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import { destination, type Campaign, type CampaignLink } from "@/lib/campaigns";
import CampaignReport, { ReportSkeleton } from "./CampaignReport";
import CampaignSelect, { campaignInput } from "./CampaignSelect";
import ShareAnalytics from "./ShareAnalytics";
import ConfirmDialog, { type ConfirmOptions } from "@/components/ui/confirm-dialog";

type Catalogue = {
  campaigns: Campaign[];
  links: CampaignLink[];
  domains: { id: string; hostname: string }[];
  hasKey: boolean;
};

const panel = "rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 shadow-sm";
const field =
  "mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 font-normal focus-visible:outline-[#2c5ff6]";

async function downloadQR(link: CampaignLink) {
  try {
    const anchor = document.createElement("a");
    anchor.href = await QRCode.toDataURL(link.shortUrl, { width: 1024, margin: 4 });
    anchor.download = "tinyur-" + (link.placement || link.channel || "link") + "-" + link.id + ".png";
    anchor.click();
  } catch {
    toast.error("Could not generate this QR code.");
  }
}

export default function CampaignsSection({ userId }: { userId: string }) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["campaigns", userId],
    queryFn: () => apiFetch<Catalogue>("/api/campaigns"),
    retry: false,
  });
  const [selected, setSelected] = useState("");
  const [editor, setEditor] = useState<"new" | "tracking" | "link" | null>(null);
  const [linkId, setLinkId] = useState("");
  const [sharing, setSharing] = useState("");
  const [confirm, setConfirm] = useState<{ open: boolean; options: ConfirmOptions | null }>({
    open: false,
    options: null,
  });
  const save = useMutation({
    mutationFn: (body: object) =>
      apiFetch<{ id: string }>(editor === "link" ? "/api/campaigns/links" : "/api/campaigns", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: ["campaigns", userId] });
      if (editor !== "link") setSelected(result.id);
      setEditor(null);
      toast.success(editor === "link" ? "Link saved" : "Campaign saved");
    },
  });
  const manage = useMutation({
    mutationFn: ({ url, method, body }: { url: string; method: string; body: object; done: string }) =>
      apiFetch(url, { method, body: JSON.stringify(body) }),
    onSuccess: async (_, { done }) => {
      await client.invalidateQueries({ queryKey: ["campaigns", userId] });
      toast.success(done);
    },
    onError: (error) => toast.error(error.message),
  });
  function open(mode: typeof editor, id = "") {
    setSharing("");
    save.reset();
    setLinkId(id);
    setEditor(mode);
  }
  if (query.isPending) return <CampaignsSkeleton />;
  if (query.error)
    return (
      <section className={panel} role="alert">
        {query.error.message}{" "}
        {query.error instanceof ApiError && query.error.status === 403 ? (
          <Link className="underline" href="/pricing">
            View plans
          </Link>
        ) : (
          <Button size="sm" onClick={() => query.refetch()}>
            Retry
          </Button>
        )}
      </section>
    );

  const { campaigns, links, hasKey, domains } = query.data;
  const campaign = campaigns.find((c) => c.id === selected) ?? campaigns[0];
  const assigned = links.filter((l) => l.campaignId === campaign?.id);
  const editing = editor === "tracking" ? campaign : undefined;
  const channels = usedChannels(links);
  const busy = save.isPending || manage.isPending;
  const linkCount = assigned.length + (assigned.length === 1 ? " link" : " links");

  const ask = (options: ConfirmOptions) => setConfirm({ open: true, options });
  const closeConfirm = () => setConfirm((c) => ({ ...c, open: false }));

  function toggleCampaign() {
    const enable = () =>
      manage.mutate({
        url: "/api/campaigns",
        method: "PATCH",
        body: { id: campaign.id, disabled: false },
        done: "Campaign enabled",
      });
    if (campaign.disabledAt) return enable();
    ask({
      title: "Disable “" + campaign.name + "”?",
      tone: "warning",
      confirmLabel: "Disable campaign",
      pendingLabel: "Disabling…",
      body: (
        <>
          <p>
            Its {linkCount} will show a “link disabled” page instead of redirecting, and no clicks are
            recorded while it’s off.
          </p>
          <p>Links, labels, partner access and reports are kept. You can enable it again at any time.</p>
        </>
      ),
      onConfirm: () =>
        manage.mutate(
          {
            url: "/api/campaigns",
            method: "PATCH",
            body: { id: campaign.id, disabled: true },
            done: "Campaign disabled",
          },
          { onSuccess: closeConfirm },
        ),
    });
  }

  function deleteCampaign() {
    ask({
      title: "Delete “" + campaign.name + "”?",
      tone: "danger",
      confirmLabel: "Delete campaign",
      pendingLabel: "Deleting…",
      body: (
        <>
          <ul className="list-disc space-y-1 pl-4">
            <li>
              Its {linkCount} stay in your account as regular short links
              {campaign.disabledAt ? " and remain disabled." : ", so printed QR codes keep working."}
            </li>
            <li>Partner access to these links is revoked.</li>
            <li>This campaign’s report is removed.</li>
          </ul>
          <p className="font-medium text-neutral-900">This can’t be undone.</p>
        </>
      ),
      onConfirm: () =>
        manage.mutate(
          { url: "/api/campaigns", method: "DELETE", body: { id: campaign.id }, done: "Campaign deleted" },
          {
            onSuccess: () => {
              closeConfirm();
              setSelected("");
              open(null);
            },
          },
        ),
    });
  }

  function toggleLink(link: CampaignLink) {
    const update = (disabled: boolean, onSuccess?: () => void) =>
      manage.mutate(
        {
          url: "/api/campaigns/links",
          method: "PATCH",
          body: { id: link.id, disabled },
          done: disabled ? "Link disabled" : "Link enabled",
        },
        { onSuccess },
      );
    if (link.disabled) return update(false);
    ask({
      title: "Disable this link?",
      tone: "warning",
      confirmLabel: "Disable link",
      pendingLabel: "Disabling…",
      body: (
        <>
          <p className="break-all font-medium text-neutral-900">{link.shortUrl}</p>
          <p>It will show a “link disabled” page instead of redirecting until you enable it again.</p>
        </>
      ),
      onConfirm: () => update(true, closeConfirm),
    });
  }

  return (
    <div className="space-y-5 text-sm text-neutral-900">
      <ConfirmDialog
        open={confirm.open}
        options={confirm.options}
        pending={manage.isPending}
        onClose={closeConfirm}
      />
      <section className={panel}>
        <div className="flex flex-wrap items-end gap-3">
          {campaign ? (
            <CampaignSelect
              label="Campaign"
              className="grid min-w-0 flex-1 basis-56 gap-1 font-semibold"
              value={campaign.id}
              disabled={busy}
              onChange={(id) => {
                setSelected(id);
                open(null);
              }}
              options={campaigns.map((c) => [c.id, c.disabledAt ? c.name + " (disabled)" : c.name])}
            />
          ) : (
            <div className="flex-1">
              <h2 className="text-xl font-bold">Campaigns</h2>
              <p className="mt-1 text-neutral-600">
                Create a campaign to compare links across channels and QR placements.
              </p>
            </div>
          )}
          {campaign && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => open("tracking")}
            >
              Tracking
            </Button>
          )}
          {campaign && (
            <Button size="sm" variant="outline" disabled={busy} onClick={toggleCampaign}>
              {campaign.disabledAt ? "Enable campaign" : "Disable"}
            </Button>
          )}
          {campaign && (
            <Button
              size="sm"
              variant="ghost"
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
              disabled={busy}
              onClick={deleteCampaign}
            >
              Delete
            </Button>
          )}
          <Button
            size="sm"
            variant={campaign ? "outline" : "default"}
            disabled={busy}
            onClick={() => open("new")}
          >
            New campaign
          </Button>
          {campaign && (
            <Button size="sm" disabled={busy} onClick={() => open("link")}>
              Add link
            </Button>
          )}
        </div>
        {campaign?.disabledAt && (
          <p role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
            This campaign is disabled. Its {linkCount} show a “link disabled” page instead of redirecting,
            and no clicks are recorded.
          </p>
        )}
        {editor && (
          <form
            key={editor + linkId}
            className="mt-5 space-y-4 border-t border-neutral-200 pt-5"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              if (editor === "link") {
                save.mutate({
                  ...Object.fromEntries(data),
                  id: linkId || undefined,
                  campaignId: campaign.id,
                });
              } else {
                save.mutate({
                  name: editing?.name ?? data.get("name"),
                  id: editing?.id,
                  registrations: data.has("registrations"),
                  enquiries: data.has("enquiries"),
                });
              }
            }}
          >
            {editor === "link" ? (
              <>
                <CampaignSelect
                  label="Create or assign a link"
                  className="grid gap-1 font-semibold"
                  value={linkId}
                  onChange={setLinkId}
                  options={[
                    ["", "Create a separate short link"],
                    ...links.map((link): [string, string] => {
                      const name = campaigns.find((c) => c.id === link.campaignId)?.name;
                      return [link.id, name ? link.shortUrl + " • " + name : link.shortUrl];
                    }),
                  ]}
                />
                <LinkFields
                  link={links.find((l) => l.id === linkId)}
                  campaign={campaign}
                  domains={domains}
                  hasKey={hasKey}
                  channels={channels}
                />
              </>
            ) : (
              <>
                {!editing && (
                  <label className="block font-semibold">
                    Campaign name
                    <input className={field} name="name" required maxLength={100} />
                  </label>
                )}
                <fieldset className="space-y-2" disabled={!hasKey}>
                  <legend className="font-semibold">Confirmed outcomes</legend>
                  <p className="text-neutral-600">
                    Enable each outcome only once your registration server sends confirmations to
                    /api/conversions. Changes apply to future clicks.
                  </p>
                  {!hasKey && (
                    <Link className="block text-[#1f4cdb] underline" href="/account/api">
                      Create an API key to enable tracking
                    </Link>
                  )}
                  <label className="block">
                    <input
                      type="checkbox"
                      name="registrations"
                      defaultChecked={editing?.registrations}
                    />{" "}
                    Registrations
                  </label>
                  <label className="block">
                    <input type="checkbox" name="enquiries" defaultChecked={editing?.enquiries} />{" "}
                    Exhibitor enquiries
                  </label>
                </fieldset>
              </>
            )}
            {save.error && (
              <p role="alert" className="text-red-700">
                {save.error.message}
              </p>
            )}
            <div className="flex gap-2">
              <Button size="sm" type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : editor === "link" ? "Save link" : "Save campaign"}
              </Button>
              <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => open(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </section>
      {campaign && (
        <>
          <CampaignReport campaign={campaign} links={links} hasKey={hasKey} userId={userId} />
          <section className={panel}>
            <h2 className="text-lg font-bold">Campaign links ({assigned.length})</h2>
            <p className="mt-1 text-neutral-600">
              Use a dedicated link for each QR placement. Visits count when the link opens, including any
              shared copies. Scanning alone adds no click.
            </p>
            <ul className="mt-3 divide-y divide-neutral-200">
              {assigned.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className={"min-w-0 break-all" + (l.disabled || campaign.disabledAt ? " opacity-60" : "")}>
                    <a
                      className="font-semibold text-[#1f4cdb] hover:underline"
                      href={l.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {l.shortUrl}
                    </a>
                    {l.disabled && (
                      <span className="ml-2 rounded-full bg-neutral-200 px-2 py-0.5 text-xs font-medium text-neutral-700">
                        Disabled
                      </span>
                    )}
                    <p className="text-neutral-600">
                      {[l.channel || "Unassigned", l.partner, l.placement].filter(Boolean).join(" / ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        open("link", l.id);
                        window.scrollTo({ top: 0 });
                      }}
                    >
                      Edit
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => downloadQR(l)}>
                      Download QR
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-expanded={sharing === l.id}
                      className={
                        sharing === l.id ? "border-[#2c5ff6] bg-blue-50 text-[#1f4cdb] hover:bg-blue-50" : undefined
                      }
                      onClick={() => setSharing(sharing === l.id ? "" : l.id)}
                    >
                      Share analytics
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      title={
                        campaign.disabledAt && l.disabled
                          ? "The campaign is also disabled, so this link stays off until you enable the campaign."
                          : undefined
                      }
                      onClick={() => toggleLink(l)}
                    >
                      {l.disabled ? "Enable" : "Disable"}
                    </Button>
                  </div>
                  {sharing===l.id && <ShareAnalytics userId={userId} linkId={l.id}/>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function CampaignsSkeleton() {
  return (
    <SkeletonGroup label="Loading campaigns" className="space-y-5">
      <section className={panel}>
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid min-w-0 flex-1 basis-56 gap-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-32 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </section>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-10 w-72 max-w-full rounded-lg" />
        </div>
        <ReportSkeleton />
      </section>
      <section className={panel}>
        <Skeleton className="h-6 w-44" />
        <Skeleton className="mt-2 h-4 w-full max-w-xl" />
        <div className="mt-3 divide-y divide-neutral-200">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-60 max-w-full" />
                <Skeleton className="h-3.5 w-36" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-9 w-14 rounded-full" />
                <Skeleton className="h-9 w-28 rounded-full" />
                <Skeleton className="h-9 w-32 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </SkeletonGroup>
  );
}

/** Channels this account has already used, most frequent first, merged case-insensitively. */
function usedChannels(links: CampaignLink[]) {
  const seen = new Map<string, { name: string; count: number }>();
  for (const l of links) {
    const name = l.channel?.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const entry = seen.get(key);
    if (entry) entry.count++;
    else seen.set(key, { name, count: 1 });
  }
  return [...seen.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((c) => c.name);
}

function LinkFields({
  link,
  campaign,
  domains,
  hasKey,
  channels,
}: {
  link?: CampaignLink;
  campaign: Campaign;
  domains: Catalogue["domains"];
  hasKey: boolean;
  channels: string[];
}) {
  const [raw, setRaw] = useState(link?.originalUrl ?? "");
  const [channel, setChannel] = useState(link?.channel ?? "");
  const [placement, setPlacement] = useState(link?.placement ?? "");
  let preview = "";
  try {
    const tracked = hasKey && (campaign.registrations || campaign.enquiries);
    preview = destination(
      raw,
      campaign.name,
      { channel: channel.trim(), placement: placement.trim(), partner: null },
      tracked ? "CLICK_ID" : undefined,
    );
  } catch {
    /* Show guidance while the URL is incomplete. */
  }
  return (
    <>
      {link && (
        <p>
          Saving keeps the short URL and updates future visits. Earlier clicks stay with the original
          campaign and labels.
          {link.campaignId && link.campaignId!==campaign.id && " Moving this link revokes its existing partner invitations."}
        </p>
      )}
      <label className="block font-semibold">
        Destination URL
        <input
          className={field}
          type="url"
          required
          name="originalUrl"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="grid gap-1">
          <label htmlFor="campaign-channel">Channel</label>
          <Autocomplete
            id="campaign-channel"
            size="small"
            freeSolo
            forcePopupIcon={channels.length > 0}
            options={channels}
            inputValue={channel}
            onInputChange={(_, value) => setChannel(value)}
            sx={{ "& .MuiOutlinedInput-root": campaignInput }}
            slotProps={{ listbox: { sx: { fontFamily: "inherit", fontSize: 14 } } }}
            renderInput={(params) => (
              <TextField
                {...params}
                name="channel"
                placeholder={channels.length ? undefined : "Type a channel, e.g. Email"}
                inputProps={{ ...params.inputProps, maxLength: 100 }}
              />
            )}
          />
        </div>
        <label>
          Partner / exhibitor
          <input className={field} name="partner" maxLength={100} defaultValue={link?.partner ?? ""} />
        </label>
        <label>
          QR placement
          <input
            className={field}
            name="placement"
            maxLength={100}
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
          />
        </label>
        {!link && (
          <>
            <label>
              Prefix (optional)
              <input className={field} name="prefix" maxLength={20} minLength={2} />
            </label>
            {domains.length > 0 && (
              <CampaignSelect
                label="Domain"
                className="grid min-w-0 gap-1"
                name="domainId"
                options={[
                  ["", "Default domain"],
                  ...domains.map((d): [string, string] => [d.id, d.hostname]),
                ]}
              />
            )}
          </>
        )}
      </div>
      <p className="break-all rounded-lg bg-neutral-50 p-3 text-neutral-700" aria-live="polite">
        <strong>Destination preview</strong>
        <br />
        {preview || "Enter an HTTP or HTTPS address."}
      </p>
    </>
  );
}
