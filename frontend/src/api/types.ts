/**
 * Frozen API contract . The Laravel API and the mock return EXACTLY these shapes;
 * both implementations satisfy the ApiClient interface in ./client.ts, so swapping mock → real
 * at integration time is a compile-checked change.
 */

export type Visibility = "public" | "private";

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  avatar?: string | null;
}

export interface AuthUser extends User {
  email: string;
}

export interface Post {
  id: number;
  author: User;
  body: string | null;
  image_url?: string | null;
  visibility: Visibility;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  /** Denormalized preview of the most recent likers (avatars stack); full list via postLikers. */
  likers_preview?: User[];
  created_at: string;
}

export interface Comment {
  id: number;
  author: User;
  body: string;
  parent_id: number | null;
  like_count: number;
  liked_by_me: boolean;
  /** Denormalized preview of the most recent likers (avatars stack); full list via commentLikers. */
  likers_preview?: User[];
  replies: Comment[];
  created_at: string;
}

/** Cursor envelope shared by every list endpoint. */
export interface Page<T> {
  data: T[];
  next_cursor: string | null;
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface CreatePostPayload {
  body: string;
  image?: File | null;
  visibility: Visibility;
}

export interface LikeResult {
  liked: boolean;
  like_count: number;
}
