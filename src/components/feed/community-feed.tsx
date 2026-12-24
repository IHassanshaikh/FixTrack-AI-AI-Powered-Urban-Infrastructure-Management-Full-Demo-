"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Heart,
  MessageCircle,
  Share2,
  MapPin,
  Layers,
  Send,
  Search,
  Sparkles,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { StatusBadge, SeverityBadge, PriorityPill } from "@/components/shared/badges";
import { CATEGORIES, CATEGORY_LABELS, ROLE_LABELS } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/utils";

export interface FeedPost {
  id: string;
  trackingNumber: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  priorityScore: number;
  status: string;
  address: string;
  area: string | null;
  city: string | null;
  landmark: string | null;
  clusterKey: string | null;
  clusterCount: number;
  createdAt: string;
  author: { id: string; name: string; role: string };
  images: Array<{ id: string; imagePath: string }>;
  aiDetection: { detectedIssue: string | null; confidence: number } | null;
  likeCount: number;
  commentCount: number;
  reshareCount: number;
  likedByMe: boolean;
  resharedByMe: boolean;
  comments: Array<{
    id: string;
    content: string;
    createdAt: string;
    user: { id: string; name: string; role: string };
  }>;
}

export function CommunityFeedClient({
  initialItems,
  isAuthenticated,
}: {
  initialItems: FeedPost[];
  isAuthenticated: boolean;
}) {
  const [items, setItems] = useState<FeedPost[]>(initialItems);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [likeLoading, setLikeLoading] = useState<Record<string, boolean>>({});
  const [reshareLoading, setReshareLoading] = useState<Record<string, boolean>>({});
  const [commentLoading, setCommentLoading] = useState<Record<string, boolean>>({});

  const filtered = items.filter((item) => {
    if (category !== "ALL" && item.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        (item.area ?? "").toLowerCase().includes(q) ||
        item.trackingNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function toggleLike(postId: string) {
    if (!isAuthenticated) {
      toast.info("Please sign in to like complaints.");
      return;
    }
    setLikeLoading((p) => ({ ...p, [postId]: true }));
    try {
      const res = await fetch(`/api/complaints/${postId}/like`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update like.");
      setItems((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: data.liked, likeCount: data.likeCount } : p
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update like.");
    } finally {
      setLikeLoading((p) => ({ ...p, [postId]: false }));
    }
  }

  async function toggleReshare(post: FeedPost) {
    if (navigator.clipboard) {
      const url = `${window.location.origin}/track?q=${encodeURIComponent(post.trackingNumber)}`;
      navigator.clipboard.writeText(url).catch(() => {});
    }
    if (!isAuthenticated) {
      toast.success("Tracking link copied! Sign in to record reshare.");
      return;
    }
    setReshareLoading((p) => ({ ...p, [post.id]: true }));
    try {
      const res = await fetch(`/api/complaints/${post.id}/reshare`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not reshare.");
      setItems((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, resharedByMe: data.reshared, reshareCount: data.reshareCount }
            : p
        )
      );
      toast.success(data.reshared ? "Reshared & tracking link copied!" : "Reshare removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reshare.");
    } finally {
      setReshareLoading((p) => ({ ...p, [post.id]: false }));
    }
  }

  async function submitComment(postId: string) {
    const content = (drafts[postId] ?? "").trim();
    if (!content) return;
    if (!isAuthenticated) {
      toast.info("Please sign in to post a comment.");
      return;
    }
    setCommentLoading((p) => ({ ...p, [postId]: true }));
    try {
      const res = await fetch(`/api/complaints/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not comment.");

      setItems((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                commentCount: p.commentCount + 1,
                comments: [...p.comments, data.comment],
              }
            : p
        )
      );
      setDrafts((prev) => ({ ...prev, [postId]: "" }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
      toast.success("Comment posted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not comment.");
    } finally {
      setCommentLoading((p) => ({ ...p, [postId]: false }));
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Search + Category Pills */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search complaints, areas, or tracking #..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm transition focus:border-red-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory("ALL")}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === "ALL"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700"
            }`}
          >
            All Issues
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === c
                  ? "bg-red-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700"
              }`}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No public complaints match your filter.
        </div>
      ) : (
        filtered.map((post) => {
          const initials = post.author.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          const isExpanded = Boolean(expandedComments[post.id]);
          const visibleComments = isExpanded ? post.comments : post.comments.slice(0, 2);
          const hiddenCount = Math.max(0, post.comments.length - 2);

          return (
            <article
              key={post.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
            >
              {/* Post Header */}
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-red-700 text-xs font-bold text-white shadow-xs">
                    {initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900">{post.author.name}</span>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                        {ROLE_LABELS[post.author.role] ?? post.author.role}
                      </span>
                    </div>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3 text-red-600" />
                      <span>{post.area || post.city || post.address}</span>
                      <span>• {formatRelativeTime(post.createdAt)}</span>
                    </p>
                  </div>
                </div>
                <StatusBadge status={post.status} />
              </div>

              {/* Post Image */}
              {post.images.length > 0 && (
                <div className="relative bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.images[0].imagePath}
                    alt={post.title}
                    className="max-h-[480px] w-full object-cover"
                  />
                  {post.clusterCount > 1 && (
                    <Link
                      href={`/track?q=${encodeURIComponent(post.trackingNumber)}`}
                      className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs hover:bg-red-600"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      {post.clusterCount} reports in this radius
                    </Link>
                  )}
                </div>
              )}

              {/* Action Bar */}
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    disabled={likeLoading[post.id]}
                    onClick={() => toggleLike(post.id)}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold transition ${
                      post.likedByMe ? "text-red-600" : "text-slate-600 hover:text-red-600"
                    }`}
                  >
                    {likeLoading[post.id] ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Heart className="h-5 w-5" fill={post.likedByMe ? "currentColor" : "none"} />
                    )}
                    <span>{post.likeCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-slate-950"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span>{post.commentCount}</span>
                  </button>

                  <button
                    type="button"
                    disabled={reshareLoading[post.id]}
                    onClick={() => toggleReshare(post)}
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold transition ${
                      post.resharedByMe
                        ? "text-emerald-700"
                        : "text-slate-600 hover:text-emerald-700"
                    }`}
                  >
                    {reshareLoading[post.id] ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Share2 className="h-5 w-5" />
                    )}
                    <span>{post.reshareCount}</span>
                  </button>
                </div>

                <Link
                  href={`/track?q=${encodeURIComponent(post.trackingNumber)}`}
                  className="font-mono text-xs font-semibold text-red-600 hover:underline"
                >
                  Track {post.trackingNumber} →
                </Link>
              </div>

              {/* Caption & Details */}
              <div className="space-y-2.5 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={post.severity} />
                  <PriorityPill score={post.priorityScore} />
                  {post.aiDetection?.detectedIssue && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                      <Sparkles className="h-3 w-3" />
                      AI: {post.aiDetection.detectedIssue} (
                      {Math.round(post.aiDetection.confidence * 100)}%)
                    </span>
                  )}
                  {post.status === "RESOLVED" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verified Fixed
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-900">{post.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{post.description}</p>
                </div>

                <p className="text-xs text-slate-500">
                  <strong>Address:</strong> {post.address}
                  {post.landmark ? ` (near ${post.landmark})` : ""}
                </p>

                {/* Comments + See More Toggle */}
                {post.comments.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    {visibleComments.map((cm) => (
                      <div key={cm.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <span className="font-bold text-slate-900">{cm.user.name}</span>{" "}
                        <span className="text-slate-700">{cm.content}</span>
                        <span className="ml-2 text-[10px] text-slate-400">
                          {formatRelativeTime(cm.createdAt)}
                        </span>
                      </div>
                    ))}

                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedComments((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            Show fewer comments
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            See {hiddenCount} more comment{hiddenCount === 1 ? "" : "s"}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* Comment Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitComment(post.id);
                  }}
                  className="mt-2 flex items-center gap-2 pt-1"
                >
                  <input
                    value={drafts[post.id] ?? ""}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder={
                      isAuthenticated ? "Add a public comment and press Enter..." : "Sign in to comment..."
                    }
                    className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs transition focus:border-red-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={commentLoading[post.id]}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700 disabled:opacity-60"
                    aria-label="Post comment"
                  >
                    {commentLoading[post.id] ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </button>
                </form>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
