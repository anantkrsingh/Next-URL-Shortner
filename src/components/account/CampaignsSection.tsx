"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import Tooltip from "@mui/material/Tooltip";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiEdit2,
  FiFolder,
  FiPause,
  FiPlay,
  FiPlus,
  FiShare2,
  FiTrash2,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import ConfirmDialog, { type ConfirmOptions } from "@/components/ui/confirm-dialog";
import FormDialog from "@/components/ui/form-dialog";
import { ApiError, apiFetch } from "@/lib/api";
import type { Campaign, CampaignLink } from "@/lib/campaigns";
import { cn } from "@/lib/utils";
import CampaignReport, { ReportSkeleton } from "./CampaignReport";
import { CampaignDialog, LinkDialog, type CampaignBody } from "./CampaignDialogs";
import ShareAnalytics from "./ShareAnalytics";

export type Catalogue = {
  campaigns: Campaign[];
  links: CampaignLink[];
  domains: { id: string; hostname: string }[];
  hasKey: boolean;
  defaultHost: string;
};

/** Shared by the campaigns pages and the dashboard breadcrumb, so they read one cache entry. */
export const campaignsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["campaigns", userId],
    queryFn: () => apiFetch<Catalogue>("/api/campaigns"),
    retry: false,
  });

export const campaignPath = (id: string) => "/account/campaigns/" + id;

type Dialog =
  | { kind: "campaign"; editId?: string }
  | { kind: "link"; editId?: string }
  | { kind: "share"; linkId: string }
  | null;

const PAGE_SIZE = 10;
const panel = "rounded-2xl border border-neutral-200 bg-white shadow-sm";
const th = "px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-neutral-500";
const td = "px-4 py-3 align-middle";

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

const number = (n: number) => n.toLocaleString("en-IN");
const countLabel = (n: number) => n + (n === 1 ? " link" : " links");

function StatusBadge({ off }: { off: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        off ? "bg-neutral-100 text-neutral-600" : "bg-emerald-50 text-emerald-700",
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", off ? "bg-neutral-400" : "bg-emerald-500")} />
      {off ? "Disabled" : "Active"}
    </span>
  );
}

function ChannelChips({ channels, max = 3 }: { channels: string[]; max?: number }) {
  if (!channels.length) return <span className="text-neutral-400">—</span>;
  return (
    <span className="flex flex-wrap gap-1" title={channels.join(", ")}>
      {channels.slice(0, max).map((name) => (
        <span key={name} className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-xs font-medium text-neutral-700">
          {name}
        </span>
      ))}
      {channels.length > max && (
        <span className="px-1 py-0.5 text-xs text-neutral-500">+{channels.length - max}</span>
      )}
    </span>
  );
}

/** Compact icon button with a tooltip; the label is also its accessible name. */
function IconAction({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip title={label} arrow placement="top" disableInteractive>
      <span className="inline-flex">
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            onClick();
          }}
          className={cn(
            "grid size-8 place-items-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#2c5ff6] disabled:pointer-events-none disabled:opacity-40",
            danger && "hover:bg-red-50 hover:text-red-700",
          )}
        >
          {children}
        </button>
      </span>
    </Tooltip>
  );
}

/**
 * Without campaignId: the paginated campaigns table.
 * With campaignId: that campaign's details, performance report and links.
 */
export default function CampaignsSection({ userId, campaignId }: { userId: string; campaignId?: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const query = useQuery(campaignsQuery(userId));
  const [page, setPage] = useState(1);
  // "Add links" on a new campaign lands on its page with ?add=link: start with the link dialog open.
  const [dialog, setDialog] = useState<Dialog>(() =>
    campaignId && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("add") === "link"
      ? { kind: "link" }
      : null,
  );
  const [dialogKey, setDialogKey] = useState(0);
  const [confirm, setConfirm] = useState<{ open: boolean; options: ConfirmOptions | null }>({
    open: false,
    options: null,
  });

  const refresh = () => client.invalidateQueries({ queryKey: ["campaigns", userId] });
  const saveCampaign = useMutation({
    mutationFn: ({ body }: { body: CampaignBody; then: "close" | "links" }) =>
      apiFetch<{ id: string }>("/api/campaigns", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: async (result, { body, then }) => {
      await refresh();
      toast.success(body.id ? "Campaign saved" : "Campaign created");
      setDialog(null);
      if (then === "links") router.push(campaignPath(result.id) + "?add=link");
      else if (!body.id) setPage(1); // Newest first, so a new campaign is on page 1.
    },
  });
  const saveLink = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ id: string }>("/api/campaigns/links", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: async (_, body) => {
      await refresh();
      setDialog(null);
      toast.success(body.id ? "Link saved" : "Link added");
    },
  });
  const manage = useMutation({
    mutationFn: ({ url, method, body }: { url: string; method: string; body: object; done: string }) =>
      apiFetch(url, { method, body: JSON.stringify(body) }),
    onSuccess: async (_, { done }) => {
      await refresh();
      toast.success(done);
    },
    onError: (error) => toast.error(error.message),
  });

  function openDialog(next: Dialog) {
    saveCampaign.reset();
    saveLink.reset();
    setDialogKey((k) => k + 1);
    setDialog(next);
  }

  // Drop ?add=link once it has been read, so a reload doesn't reopen the dialog.
  useEffect(() => {
    if (campaignId && new URLSearchParams(window.location.search).has("add")) {
      router.replace(campaignPath(campaignId), { scroll: false });
    }
  }, [campaignId, router]);

  if (query.isPending) return <CampaignsSkeleton detail={!!campaignId} />;
  if (query.error)
    return (
      <section className={cn(panel, "p-6")} role="alert">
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

  const { campaigns, links, hasKey, domains, defaultHost } = query.data;
  const campaign = campaignId ? campaigns.find((c) => c.id === campaignId) : undefined;
  const linksOf = (id: string) => links.filter((l) => l.campaignId === id);
  const clicksOf = (id: string) => linksOf(id).reduce((sum, l) => sum + l.clicks, 0);
  const busy = saveCampaign.isPending || saveLink.isPending || manage.isPending;
  // Channels already used in any campaign or link, offered when typing channels.
  const channelSuggestions = [
    ...new Map(
      [...campaigns.flatMap((c) => c.channels), ...links.flatMap((l) => (l.channel ? [l.channel] : []))].map(
        (name) => [name.trim().toLowerCase(), name.trim()] as const,
      ),
    ).values(),
  ]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const ask = (options: ConfirmOptions) => setConfirm({ open: true, options });
  const closeConfirm = () => setConfirm((c) => ({ ...c, open: false }));

  function toggleCampaign(target: Campaign) {
    const update = (disabled: boolean, onSuccess?: () => void) =>
      manage.mutate(
        {
          url: "/api/campaigns",
          method: "PATCH",
          body: { id: target.id, disabled },
          done: disabled ? "Campaign disabled" : "Campaign enabled",
        },
        { onSuccess },
      );
    if (target.disabledAt) return update(false);
    ask({
      title: "Disable “" + target.name + "”?",
      tone: "warning",
      confirmLabel: "Disable campaign",
      pendingLabel: "Disabling…",
      body: (
        <>
          <p>
            Its {countLabel(linksOf(target.id).length)} will show a “link disabled” page instead of redirecting,
            and no clicks are recorded while it’s off.
          </p>
          <p>Links, labels, partner access and reports are kept. You can enable it again at any time.</p>
        </>
      ),
      onConfirm: () => update(true, closeConfirm),
    });
  }

  function deleteCampaign(target: Campaign) {
    ask({
      title: "Delete “" + target.name + "”?",
      tone: "danger",
      confirmLabel: "Delete campaign",
      pendingLabel: "Deleting…",
      body: (
        <>
          <ul className="list-disc space-y-1 pl-4">
            <li>
              Its {countLabel(linksOf(target.id).length)} stay in your account as regular short links
              {target.disabledAt ? " and remain disabled." : ", so printed QR codes keep working."}
            </li>
            <li>Partner access to these links is revoked.</li>
            <li>This campaign’s report is removed.</li>
          </ul>
          <p className="font-medium text-neutral-900">This can’t be undone.</p>
        </>
      ),
      onConfirm: () =>
        manage.mutate(
          { url: "/api/campaigns", method: "DELETE", body: { id: target.id }, done: "Campaign deleted" },
          {
            onSuccess: () => {
              closeConfirm();
              if (campaignId) router.push("/account/campaigns");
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

  const editingCampaign =
    dialog?.kind === "campaign" && dialog.editId ? campaigns.find((c) => c.id === dialog.editId) : undefined;
  const editingLink = dialog?.kind === "link" && dialog.editId ? links.find((l) => l.id === dialog.editId) : undefined;
  const sharingLink = dialog?.kind === "share" ? links.find((l) => l.id === dialog.linkId) : undefined;

  const dialogs = (
    <>
      <ConfirmDialog open={confirm.open} options={confirm.options} pending={manage.isPending} onClose={closeConfirm} />
      <CampaignDialog
        key={"c" + dialogKey}
        open={dialog?.kind === "campaign"}
        campaign={editingCampaign}
        suggestions={channelSuggestions}
        pending={saveCampaign.isPending}
        error={saveCampaign.error?.message}
        onClose={() => setDialog(null)}
        onSave={(body, then) => saveCampaign.mutate({ body, then })}
      />
      {campaign && (
        <LinkDialog
          key={"l" + dialogKey}
          open={dialog?.kind === "link"}
          campaign={campaign}
          campaigns={campaigns}
          links={links}
          editing={editingLink}
          domains={domains}
          defaultHost={defaultHost}
          pending={saveLink.isPending}
          error={saveLink.error?.message}
          onClose={() => setDialog(null)}
          onSave={(body) => saveLink.mutate(body)}
        />
      )}
      <FormDialog
        open={!!sharingLink}
        onClose={() => setDialog(null)}
        title="Share analytics"
        subtitle={<span className="break-all">{sharingLink?.shortUrl}</span>}
        maxWidth="md"
      >
        {sharingLink && <ShareAnalytics userId={userId} linkId={sharingLink.id} />}
      </FormDialog>
    </>
  );

  /* ------------------------------ Campaign detail ------------------------------ */
  if (campaignId) {
    if (!campaign)
      return (
        <section className={cn(panel, "p-8 text-center text-sm text-neutral-900")}>
          <h2 className="text-lg font-bold">Campaign not found</h2>
          <p className="mt-1 text-neutral-600">It may have been deleted, or it belongs to another account.</p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/account/campaigns">Back to campaigns</Link>
          </Button>
        </section>
      );

    const assigned = linksOf(campaign.id);
    return (
      <div className="space-y-5 text-sm text-neutral-900">
        {dialogs}

        <section className={cn(panel, "p-4 sm:p-6")}>
          <Link
            href="/account/campaigns"
            className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900 hover:underline"
          >
            <FiArrowLeft className="size-4" aria-hidden="true" /> All campaigns
          </Link>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold">{campaign.name}</h2>
                <StatusBadge off={!!campaign.disabledAt} />
              </div>
              {campaign.description && <p className="max-w-2xl text-neutral-600">{campaign.description}</p>}
              <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-neutral-600">
                <div className="flex items-center gap-1.5">
                  <dt>Links</dt>
                  <dd className="font-semibold text-neutral-900 tabular-nums">{assigned.length}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <dt>Clicks</dt>
                  <dd className="font-semibold text-neutral-900 tabular-nums">{number(clicksOf(campaign.id))}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <dt>Channels</dt>
                  <dd>
                    <ChannelChips channels={campaign.channels} max={8} />
                  </dd>
                </div>
              </dl>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" disabled={busy} onClick={() => openDialog({ kind: "link" })}>
                <FiPlus aria-hidden="true" /> Add link
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => openDialog({ kind: "campaign", editId: campaign.id })}
              >
                <FiEdit2 aria-hidden="true" /> Edit
              </Button>
              <IconAction
                label={campaign.disabledAt ? "Enable campaign" : "Disable campaign"}
                disabled={busy}
                onClick={() => toggleCampaign(campaign)}
              >
                {campaign.disabledAt ? (
                  <FiPlay className="size-4" aria-hidden="true" />
                ) : (
                  <FiPause className="size-4" aria-hidden="true" />
                )}
              </IconAction>
              <IconAction label="Delete campaign" danger disabled={busy} onClick={() => deleteCampaign(campaign)}>
                <FiTrash2 className="size-4" aria-hidden="true" />
              </IconAction>
            </div>
          </div>
        </section>

        {campaign.disabledAt && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
            <strong>{campaign.name}</strong> is disabled. Its {countLabel(assigned.length)} show a “link disabled”
            page instead of redirecting, and no clicks are recorded.{" "}
            <button
              type="button"
              className="font-semibold underline underline-offset-2"
              disabled={busy}
              onClick={() => toggleCampaign(campaign)}
            >
              Enable campaign
            </button>
          </p>
        )}

        <CampaignReport campaign={campaign} links={links} hasKey={hasKey} userId={userId} />

        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6 sm:pt-5">
            <div className="min-w-0">
              <h2 className="text-lg font-bold">
                Links <span className="text-neutral-400">({assigned.length})</span>
              </h2>
              <p className="text-neutral-600">
                Use a separate link for each channel and QR placement. Scanning alone adds no click; opening the
                link does.
              </p>
            </div>
            {assigned.length > 0 && (
              <Button size="sm" disabled={busy} onClick={() => openDialog({ kind: "link" })}>
                <FiPlus aria-hidden="true" /> Add link
              </Button>
            )}
          </div>

          {assigned.length === 0 ? (
            <div className="border-t border-neutral-200 px-6 py-10 text-center">
              <p className="font-semibold">No links in this campaign yet</p>
              <p className="mx-auto mt-1 max-w-sm text-neutral-600">
                Add a new short link or move one you already have, then share it on each channel.
              </p>
              <Button size="sm" className="mt-4" disabled={busy} onClick={() => openDialog({ kind: "link" })}>
                <FiPlus aria-hidden="true" /> Add link
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-neutral-200">
              <table className="w-full min-w-[52rem] text-sm">
                <thead className="bg-neutral-50">
                  <tr>
                    <th scope="col" className={th + " sm:pl-6"}>Short link</th>
                    <th scope="col" className={th}>Channel</th>
                    <th scope="col" className={th}>Partner</th>
                    <th scope="col" className={th}>QR placement</th>
                    <th scope="col" className={th}>Clicks</th>
                    <th scope="col" className={th}>Status</th>
                    <th scope="col" className={th + " text-right sm:pr-6"}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {assigned.map((l) => {
                    const off = l.disabled || !!campaign.disabledAt;
                    return (
                      <tr key={l.id} className="hover:bg-neutral-50">
                        <td className={td + " max-w-72 sm:pl-6"}>
                          <a
                            className={cn(
                              "block truncate font-semibold text-[#1f4cdb] hover:underline",
                              off && "opacity-60",
                            )}
                            href={l.shortUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={l.shortUrl}
                          >
                            {l.shortUrl.replace(/^https?:\/\//, "")}
                          </a>
                          <span className="block truncate text-xs text-neutral-500" title={l.originalUrl}>
                            {l.originalUrl.replace(/^https?:\/\//, "")}
                          </span>
                        </td>
                        <td className={td}>{l.channel || <span className="text-neutral-400">—</span>}</td>
                        <td className={td}>{l.partner || <span className="text-neutral-400">—</span>}</td>
                        <td className={td + " max-w-48"}>
                          <span className="line-clamp-2">
                            {l.placement || <span className="text-neutral-400">—</span>}
                          </span>
                        </td>
                        <td className={td + " tabular-nums"}>{number(l.clicks)}</td>
                        <td className={td}>
                          <StatusBadge off={l.disabled} />
                        </td>
                        <td className={td + " sm:pr-6"}>
                          <div className="flex justify-end gap-0.5">
                            <IconAction
                              label="Edit link"
                              disabled={busy}
                              onClick={() => openDialog({ kind: "link", editId: l.id })}
                            >
                              <FiEdit2 className="size-4" aria-hidden="true" />
                            </IconAction>
                            <IconAction label="Download QR code" onClick={() => downloadQR(l)}>
                              <FiDownload className="size-4" aria-hidden="true" />
                            </IconAction>
                            <IconAction label="Share analytics" onClick={() => setDialog({ kind: "share", linkId: l.id })}>
                              <FiShare2 className="size-4" aria-hidden="true" />
                            </IconAction>
                            <IconAction
                              label={l.disabled ? "Enable link" : "Disable link"}
                              disabled={busy}
                              onClick={() => toggleLink(l)}
                            >
                              {l.disabled ? (
                                <FiPlay className="size-4" aria-hidden="true" />
                              ) : (
                                <FiPause className="size-4" aria-hidden="true" />
                              )}
                            </IconAction>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  /* ------------------------------ Campaigns list ------------------------------ */
  const pages = Math.max(1, Math.ceil(campaigns.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const visible = campaigns.slice(start, start + PAGE_SIZE);

  return (
    <div className="space-y-5 text-sm text-neutral-900">
      {dialogs}
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6 sm:pt-5">
          <div>
            <h2 className="text-lg font-bold">
              Campaigns {campaigns.length > 0 && <span className="text-neutral-400">({campaigns.length})</span>}
            </h2>
            <p className="text-neutral-600">Group the links you share for each event and compare their results.</p>
          </div>
          {campaigns.length > 0 && (
            <Button size="sm" disabled={busy} onClick={() => openDialog({ kind: "campaign" })}>
              <FiPlus aria-hidden="true" /> Create campaign
            </Button>
          )}
        </div>

        {campaigns.length === 0 ? (
          <EmptyCampaigns onCreate={() => openDialog({ kind: "campaign" })} />
        ) : (
          <>
            <div className="overflow-x-auto border-t border-neutral-200">
              <table className="w-full min-w-2xl text-sm">
                <thead className="bg-neutral-50">
                  <tr>
                    <th scope="col" className={th + " sm:pl-6"}>Campaign</th>
                    <th scope="col" className={th}>Channels</th>
                    <th scope="col" className={th}>Links</th>
                    <th scope="col" className={th}>Clicks</th>
                    <th scope="col" className={th}>Status</th>
                    <th scope="col" className={th + " text-right sm:pr-6"}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {visible.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => router.push(campaignPath(c.id))}
                      className="cursor-pointer transition-colors hover:bg-neutral-50"
                    >
                      <td className={td + " max-w-80 sm:pl-6"}>
                        <Link
                          href={campaignPath(c.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold hover:text-[#1f4cdb] hover:underline focus-visible:outline-2 focus-visible:outline-[#2c5ff6]"
                        >
                          {c.name}
                        </Link>
                        {c.description && (
                          <p className="truncate text-xs text-neutral-500" title={c.description}>
                            {c.description}
                          </p>
                        )}
                      </td>
                      <td className={td}>
                        <ChannelChips channels={c.channels} />
                      </td>
                      <td className={td + " tabular-nums"}>{linksOf(c.id).length}</td>
                      <td className={td + " tabular-nums"}>{number(clicksOf(c.id))}</td>
                      <td className={td}>
                        <StatusBadge off={!!c.disabledAt} />
                      </td>
                      <td className={td + " sm:pr-6"}>
                        <div className="flex items-center justify-end gap-0.5">
                          <IconAction
                            label="Edit campaign"
                            disabled={busy}
                            onClick={() => openDialog({ kind: "campaign", editId: c.id })}
                          >
                            <FiEdit2 className="size-4" aria-hidden="true" />
                          </IconAction>
                          <IconAction
                            label={c.disabledAt ? "Enable campaign" : "Disable campaign"}
                            disabled={busy}
                            onClick={() => toggleCampaign(c)}
                          >
                            {c.disabledAt ? (
                              <FiPlay className="size-4" aria-hidden="true" />
                            ) : (
                              <FiPause className="size-4" aria-hidden="true" />
                            )}
                          </IconAction>
                          <IconAction label="Delete campaign" danger disabled={busy} onClick={() => deleteCampaign(c)}>
                            <FiTrash2 className="size-4" aria-hidden="true" />
                          </IconAction>
                          <FiChevronRight className="ml-1 size-4 text-neutral-400" aria-hidden="true" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={current}
              pages={pages}
              start={start}
              shown={visible.length}
              total={campaigns.length}
              onPage={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}

/** Page numbers to show: all when few, otherwise first, last and the current page's neighbours. */
function pageItems(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ["gap" as const, p] : [p]));
}

function Pagination({
  page,
  pages,
  start,
  shown,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  start: number;
  shown: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const step =
    "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 font-medium text-neutral-700 hover:bg-neutral-100 disabled:pointer-events-none disabled:opacity-40";
  return (
    <nav
      aria-label="Campaign pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 sm:px-6"
    >
      <p className="text-neutral-600" aria-live="polite">
        Showing <span className="font-semibold text-neutral-900">{start + 1}</span>–
        <span className="font-semibold text-neutral-900">{start + shown}</span> of{" "}
        <span className="font-semibold text-neutral-900">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button type="button" className={step} disabled={page === 1} onClick={() => onPage(page - 1)}>
          <FiChevronLeft className="size-4" aria-hidden="true" /> Previous
        </button>
        {pageItems(page, pages).map((item, i) =>
          item === "gap" ? (
            <span key={"gap" + i} className="px-1 text-neutral-400" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-label={"Page " + item}
              aria-current={item === page ? "page" : undefined}
              onClick={() => onPage(item)}
              className={cn(
                "grid size-8 place-items-center rounded-lg font-medium tabular-nums",
                item === page ? "bg-[#2c5ff6] text-white" : "text-neutral-700 hover:bg-neutral-100",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button type="button" className={step} disabled={page === pages} onClick={() => onPage(page + 1)}>
          Next <FiChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

function EmptyCampaigns({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="border-t border-neutral-200 px-6 py-12 text-center">
      {/* Decorative: a campaign card fanning out into channels. */}
      <div aria-hidden="true" className="mx-auto mb-6 flex w-fit items-center gap-3">
        <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-left shadow-sm">
          <span className="flex items-center gap-1.5 text-xs font-semibold">
            <FiFolder className="size-3.5 text-[#2c5ff6]" /> Spring Expo
          </span>
          <span className="text-[11px] text-neutral-500">4 channels · 12 links</span>
        </div>
        <div className="h-px w-6 bg-neutral-300" />
        <div className="space-y-1.5">
          {["WhatsApp", "Email", "Print QR", "Partners"].map((name, i) => (
            <div
              key={name}
              className="flex w-36 items-center justify-between rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium shadow-xs"
            >
              {name}
              <span className="h-1.5 rounded-full bg-[#2c5ff6]/70" style={{ width: [36, 26, 18, 12][i] }} />
            </div>
          ))}
        </div>
      </div>
      <h3 className="text-xl font-bold">Keep every event’s links together</h3>
      <p className="mx-auto mt-2 max-w-md text-neutral-600">
        Create a campaign, add a link for each channel and QR placement, and see which ones bring the most
        visits.
      </p>
      <Button className="mt-5" size="sm" onClick={onCreate}>
        <FiPlus aria-hidden="true" /> Create campaign
      </Button>
    </div>
  );
}

function CampaignsSkeleton({ detail }: { detail: boolean }) {
  const rows = (cols: number[], n: number) =>
    Array.from({ length: n }, (_, r) => (
      <div key={r} className="flex items-center gap-6 border-t border-neutral-100 px-6 py-3.5">
        {cols.map((w, i) => (
          <Skeleton key={i} className="h-4" style={{ width: w }} />
        ))}
      </div>
    ));
  if (!detail)
    return (
      <SkeletonGroup label="Loading campaigns">
        <section className={panel}>
          <div className="flex items-center justify-between gap-3 p-4 sm:px-6 sm:pt-5">
            <div className="space-y-2">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <Skeleton className="h-9 w-40 rounded-full" />
          </div>
          <div className="border-t border-neutral-200 bg-neutral-50 px-6 py-3">
            <Skeleton className="h-3 w-full max-w-lg" />
          </div>
          {rows([220, 140, 30, 60, 70, 90], 5)}
          <div className="flex items-center justify-between border-t border-neutral-200 px-6 py-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-8 w-56 rounded-lg" />
          </div>
        </section>
      </SkeletonGroup>
    );
  return (
    <SkeletonGroup label="Loading campaign" className="space-y-5">
      <section className={cn(panel, "space-y-3 p-4 sm:p-6")}>
        <Skeleton className="h-4 w-28" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-7 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <Skeleton className="h-9 w-48 rounded-full" />
        </div>
      </section>
      <section className={cn(panel, "p-4 sm:p-6")}>
        <Skeleton className="h-6 w-52" />
        <ReportSkeleton />
      </section>
      <section className={panel}>
        <div className="p-4 sm:px-6 sm:pt-5">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="mt-2 h-4 w-full max-w-xl" />
        </div>
        {rows([220, 80, 100, 140, 50, 70], 4)}
      </section>
    </SkeletonGroup>
  );
}
