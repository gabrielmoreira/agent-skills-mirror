/** Response DTOs (SKILL.md §6): never return aggregates. */
export interface PostResponse {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly status: string;
}

export interface GetAllPostsResponse {
  readonly posts: PostResponse[];
}
