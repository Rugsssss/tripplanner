import { useMemo, useState, type FormEvent } from "react";
import { MessageCircle, Reply } from "lucide-react";
import { createTripAnnouncementComment } from "@/api/tripAnnouncements.api";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/UserAvatar/user-avatar";
import { useTripAnnouncementComments } from "@/hooks/useTripAnnouncementComments";
import type { TripAnnouncementComment } from "@/types/tripAnnouncement";

interface AnnouncementCommentsProps {
  tripId: string;
  announcementId: number;
  canReply: boolean;
}

interface CommentNode extends TripAnnouncementComment {
  replies: CommentNode[];
}

function buildCommentTree(comments: TripAnnouncementComment[]): CommentNode[] {
  const nodes = new Map<number, CommentNode>();
  comments.forEach((comment) => {
    nodes.set(comment.id, { ...comment, replies: [] });
  });

  const roots: CommentNode[] = [];
  nodes.forEach((comment) => {
    const parent = comment.parentCommentId === null
      ? undefined
      : nodes.get(comment.parentCommentId);
    if (parent) {
      parent.replies.push(comment);
    } else {
      roots.push(comment);
    }
  });

  return roots;
}

interface CommentThreadProps {
  comment: CommentNode;
  depth: number;
  canReply: boolean;
  replyingTo: number | null;
  replyContent: string;
  submitting: boolean;
  onReply: (commentId: number) => void;
  onReplyContentChange: (content: string) => void;
  onSubmitReply: (event: FormEvent<HTMLFormElement>, parentId: number) => void;
  onCancelReply: () => void;
}

function CommentThread({
  comment,
  depth,
  canReply,
  replyingTo,
  replyContent,
  submitting,
  onReply,
  onReplyContentChange,
  onSubmitReply,
  onCancelReply,
}: CommentThreadProps) {
  return (
    <div className="space-y-3">
      <article
        className="rounded-2xl bg-brand-white/70 p-4"
        style={{ marginLeft: `${Math.min(depth, 4) * 1.25}rem` }}
      >
        <div className="flex items-start gap-3">
          <UserAvatar
            name={comment.authorName}
            src={comment.authorAvatar}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-sm font-semibold text-brand-deep">
                {comment.authorName}
              </span>
              <time
                dateTime={comment.createdAt}
                className="text-xs text-brand-ink/60"
              >
                {new Date(comment.createdAt).toLocaleString()}
              </time>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-brand-ink/85">
              {comment.content}
            </p>
            {canReply && (
              <button
                type="button"
                onClick={() => onReply(comment.id)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-teal hover:underline"
              >
                <Reply className="size-3.5" />
                Reply
              </button>
            )}
          </div>
        </div>
      </article>

      {replyingTo === comment.id && (
        <form
          onSubmit={(event) => onSubmitReply(event, comment.id)}
          className="ml-8 space-y-2"
        >
          <label className="sr-only" htmlFor={`reply-${comment.id}`}>
            Write a reply
          </label>
          <textarea
            id={`reply-${comment.id}`}
            value={replyContent}
            onChange={(event) => onReplyContentChange(event.target.value)}
            maxLength={2000}
            rows={2}
            required
            placeholder="Write a reply…"
            className="block w-full rounded-xl border border-brand-teal/20 bg-white px-3 py-2 text-sm text-brand-deep placeholder:text-brand-ink/50 outline-none focus:border-brand-teal"
          />
          <div className="flex gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={submitting || !replyContent.trim()}
              className="rounded-full bg-brand-teal px-4 text-white hover:bg-brand-teal-hover"
            >
              {submitting ? "Replying…" : "Reply"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={submitting}
              onClick={onCancelReply}
              className="rounded-full"
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {comment.replies.map((reply) => (
        <CommentThread
          key={reply.id}
          comment={reply}
          depth={depth + 1}
          canReply={canReply}
          replyingTo={replyingTo}
          replyContent={replyContent}
          submitting={submitting}
          onReply={onReply}
          onReplyContentChange={onReplyContentChange}
          onSubmitReply={onSubmitReply}
          onCancelReply={onCancelReply}
        />
      ))}
    </div>
  );
}

export default function AnnouncementComments({
  tripId,
  announcementId,
  canReply,
}: AnnouncementCommentsProps) {
  const { comments, loading, error, refetch } =
    useTripAnnouncementComments(tripId, announcementId);
  const [commentContent, setCommentContent] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  async function submitComment(
    event: FormEvent<HTMLFormElement>,
    parentCommentId?: number,
  ) {
    event.preventDefault();
    const content = (parentCommentId === undefined
      ? commentContent
      : replyContent).trim();
    if (!content) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await createTripAnnouncementComment(tripId, announcementId, {
        content,
        ...(parentCommentId !== undefined ? { parentCommentId } : {}),
      });
      if (parentCommentId === undefined) {
        setCommentContent("");
      } else {
        setReplyContent("");
        setReplyingTo(null);
      }
      refetch();
    } catch {
      setSubmitError("Could not post your comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function startReply(commentId: number) {
    setReplyingTo(commentId);
    setReplyContent("");
    setSubmitError(null);
  }

  return (
    <section className="mt-5 border-t border-brand-teal/10 pt-4">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-brand-teal">
        <MessageCircle className="size-4" />
        Comments{comments.length > 0 ? ` (${comments.length})` : ""}
      </h4>

      {canReply && (
        <form
          onSubmit={(event) => submitComment(event)}
          className="mt-3 space-y-2"
        >
          <label className="sr-only" htmlFor={`comment-${announcementId}`}>
            Add a comment
          </label>
          <textarea
            id={`comment-${announcementId}`}
            value={commentContent}
            onChange={(event) => setCommentContent(event.target.value)}
            maxLength={2000}
            rows={2}
            required
            placeholder="Add a comment…"
            className="block w-full rounded-xl border border-brand-teal/20 bg-white px-3 py-2 text-sm text-brand-deep placeholder:text-brand-ink/50 outline-none focus:border-brand-teal"
          />
          <Button
            type="submit"
            size="sm"
            disabled={submitting || !commentContent.trim()}
            className="rounded-full bg-brand-teal px-4 text-white hover:bg-brand-teal-hover"
          >
            {submitting ? "Posting…" : "Comment"}
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {submitError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {submitError}
        </p>
      )}
      {loading ? (
        <p className="mt-3 text-sm text-brand-ink/65">Loading comments…</p>
      ) : commentTree.length > 0 ? (
        <div className="mt-3 space-y-3">
          {commentTree.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              depth={0}
              canReply={canReply}
              replyingTo={replyingTo}
              replyContent={replyContent}
              submitting={submitting}
              onReply={startReply}
              onReplyContentChange={setReplyContent}
              onSubmitReply={submitComment}
              onCancelReply={() => {
                setReplyingTo(null);
                setReplyContent("");
              }}
            />
          ))}
        </div>
      ) : commentTree.length === 0 && !error ? (
        <p className="mt-3 text-sm text-brand-ink/65">No comments yet.</p>
      ) : null}
    </section>
  );
}
