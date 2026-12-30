import type { CommentResponse } from '@support-desk/shared';
import { formatDateAndTime } from '@/shared/lib/format-date';

export function CommentList({ comments }: { comments: CommentResponse[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {comments.map((comment) => (
        <li key={comment.id} className="flex flex-col gap-1 rounded-lg border p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="font-medium">{comment.author.name}</span>
            <time dateTime={comment.createdAt} className="text-xs text-muted-foreground">
              {formatDateAndTime(comment.createdAt)}
            </time>
          </div>
          <p className="wrap-anywhere whitespace-pre-wrap">{comment.body}</p>
        </li>
      ))}
    </ul>
  );
}
