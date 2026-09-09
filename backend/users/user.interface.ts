export interface UserDto {
  id: string;
  username: string;
}

export interface CreateUserDto {
  username: string;
}

export interface UpdateUserDto {
  username?: string;
}

export interface Response {
  success: boolean;
  message?: string; // Only set when the request failed
  result?: string | number;
}

export interface Paginated {
  count: number; // Total results across all pages, not just this one
  pageSize: number;
  totalPages: number;
  current: number;
}

export interface UserResponse {
  success: boolean;
  message?: string; // Only set when the request failed
  result?: UserDto | UserDto[];
  pagination?: Paginated;
}
