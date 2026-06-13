import { memo, useState } from "react";
import type { Post } from "@/api/types";
import { Avatar } from "@/components/Avatar";
import { Dropdown } from "@/components/Dropdown";
import { useAuthedUser } from "@/lib/auth";
import { timeAgo } from "@/lib/time";
import { CommentSection } from "@/features/feed/Comments";
import { LikersModal, type LikersTarget } from "@/features/feed/LikersModal";
import { useDeletePost, useTogglePostLike } from "@/features/feed/hooks";
import { CommentIcon, ShareIcon, ThumbIcon } from "@/features/feed/icons";
import { ReactionStack } from "@/features/feed/Reactions";

function PostCardInner({ post }: { post: Post }) {
  const me = useAuthedUser();
  const toggleLike = useTogglePostLike(post.id);
  const deletePost = useDeletePost();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [likersTarget, setLikersTarget] = useState<LikersTarget | null>(null);

  const isAuthor = post.author.id === me.id;

  function onDelete() {
    if (window.confirm("Delete this post? This cannot be undone.")) {
      deletePost.mutate(post.id);
    }
  }

  return (
    <article className="cv-auto mb-4 rounded-card bg-surface pb-4 pt-6 shadow-card">
      <div className="flex items-start justify-between px-6">
        <div className="flex gap-3">
          <Avatar user={post.author} />
          <div>
            <h4 className="text-base font-semibold text-ink-strong">
              {post.author.first_name} {post.author.last_name}
            </h4>
            <p className="text-xs text-ink-faint">
              {timeAgo(post.created_at)} .{" "}
              <span
                className={
                  post.visibility === "private"
                    ? "font-medium text-ink-muted"
                    : ""
                }
              >
                {post.visibility === "private" ? "Private" : "Public"}
              </span>
            </p>
          </div>
        </div>

        {isAuthor ? (
          <Dropdown
            buttonLabel="Post options"
            button={
              <svg
                width="4"
                height="17"
                viewBox="0 0 4 17"
                fill="none"
                aria-hidden
              >
                <circle
                  cx="2"
                  cy="2"
                  r="2"
                  fill="#C4C4C4"
                />
                <circle
                  cx="2"
                  cy="8"
                  r="2"
                  fill="#C4C4C4"
                />
                <circle
                  cx="2"
                  cy="15"
                  r="2"
                  fill="#C4C4C4"
                />
              </svg>
            }
          >
            <button
              type="button"
              onClick={onDelete}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-500 hover:bg-line-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-red-500"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden
              >
                <path
                  d="M2.25 4.5h13.5M6 4.5V3a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0112 3v1.5m2.25 0V15a1.5 1.5 0 01-1.5 1.5h-7.5a1.5 1.5 0 01-1.5-1.5V4.5h10.5zM7.5 8.25v4.5M10.5 8.25v4.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Delete Post
            </button>
          </Dropdown>
        ) : null}
      </div>

      {post.body ? (
        <p className="mt-3 whitespace-pre-wrap break-words px-6 text-[15px] text-ink">
          {post.body}
        </p>
      ) : null}
      {post.image_url ? (
        <div className="mt-3 px-6">
          <img
            src={post.image_url}
            alt=""
            className="max-h-[480px] w-full rounded-card object-cover"
            loading="lazy"
          />
        </div>
      ) : null}

      <div className="mb-3 mt-3 flex items-center justify-between px-6 text-sm text-ink-faint">
        <ReactionStack
          count={post.like_count}
          likers={post.likers_preview}
          onClick={() => setLikersTarget({ kind: "post", id: post.id })}
        />
        <div className="flex items-center gap-4">
          {post.comment_count > 0 ? (
            <button
              type="button"
              onClick={() => setCommentsOpen((o) => !o)}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="font-medium text-ink-muted">
                {post.comment_count}
              </span>{" "}
              Comment
              {post.comment_count === 1 ? "" : "s"}
            </button>
          ) : null}
          <span>Share</span>
        </div>
      </div>

      <div className="mx-6 flex gap-1 rounded-card bg-[#FBFCFD] p-2 dark:bg-inset">
        <button
          type="button"
          onClick={() => toggleLike.mutate()}
          aria-pressed={post.liked_by_me}
          className={`flex flex-1 items-center justify-center gap-2 rounded-card py-2.5 text-sm font-medium transition-colors hover:bg-[#e4f1fd] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:hover:bg-[#123150] ${
            post.liked_by_me
              ? "bg-[#e4f1fd] text-primary dark:bg-[#123150]"
              : "text-ink-muted"
          }`}
        >
          <ThumbIcon filled={post.liked_by_me} />
          {post.liked_by_me ? "Liked" : "Like"}
        </button>
        <button
          type="button"
          onClick={() => setCommentsOpen((o) => !o)}
          aria-expanded={commentsOpen}
          className="flex flex-1 items-center justify-center gap-2 rounded-card py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-[#e4f1fd] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary dark:hover:bg-[#123150]"
        >
          <CommentIcon />
          Comment
        </button>
        <span className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-card py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-[#e4f1fd] dark:hover:bg-[#123150]">
          <ShareIcon />
          Share
        </span>
      </div>

      {commentsOpen ? (
        <CommentSection
          postId={post.id}
          onShowLikers={setLikersTarget}
        />
      ) : null}

      {likersTarget ? (
        <LikersModal
          target={likersTarget}
          onClose={() => setLikersTarget(null)}
        />
      ) : null}
    </article>
  );
}

/** Memoized: an optimistic like re-renders one card, not the whole list . */
export const PostCard = memo(PostCardInner);
