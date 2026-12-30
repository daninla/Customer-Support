import type { UserReference } from '@support-desk/shared';

export interface Comment {
  id: string;
  body: string;
  author: UserReference;
  createdAt: Date;
}
