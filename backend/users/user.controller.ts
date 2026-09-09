import { api, APIError } from "encore.dev/api";
import {
  CreateUserDto,
  UpdateUserDto,
  Response,
  UserResponse,
} from "./user.interface";
import UserService from "./user.service";
import log from "encore.dev/log";

// FIXME: this is a placeholder users service
log.info("Loading Users Service");

/**
 * Counts and returns the number of existing users
 */
export const count = api(
  { expose: true, method: "GET", path: "/api/count/users" },
  async (): Promise<Response> => {
    try {
      const result = await UserService.count();
      return { success: true, result };
    } catch (error) {
      throw APIError.aborted(
        error?.toString() || "Error counting existing users",
      );
    }
  },
);

/**
 * Create a new user
 */
export const create = api(
  { expose: true, method: "POST", path: "/api/users" },
  async (data: CreateUserDto): Promise<UserResponse> => {
    try {
      if (!data.username) {
        throw APIError.invalidArgument("Missing fields");
      }
      const result = await UserService.create(data);
      return result;
    } catch (error) {
      throw APIError.aborted(error?.toString() || "Error creating the user");
    }
  },
);

/**
 * Get all users, paginated when both `page` and `limit` are given
 */
export const read = api(
  { expose: true, method: "GET", path: "/api/users" },
  async ({
    page,
    limit,
  }: {
    page?: number;
    limit?: number;
  }): Promise<UserResponse> => {
    try {
      const result = await UserService.find(page, limit);
      return result;
    } catch (error) {
      throw APIError.aborted(error?.toString() || "Error getting users data");
    }
  },
);

/**
 * Get user data by id
 */
export const readOne = api(
  { expose: true, method: "GET", path: "/api/users/:id" },
  async ({ id }: { id: string }): Promise<UserResponse> => {
    try {
      const result = await UserService.findOne(id);
      return result;
    } catch (error) {
      throw APIError.aborted(error?.toString() || "Error getting user data");
    }
  },
);

/**
 * Update user data
 */
export const update = api(
  { expose: true, method: "PATCH", path: "/api/users/:id" },
  async ({
    id,
    data,
  }: {
    id: string;
    data: UpdateUserDto;
  }): Promise<UserResponse> => {
    try {
      const result = await UserService.update(id, data);
      return result;
    } catch (error) {
      throw APIError.aborted(error?.toString() || "Error updating user");
    }
  },
);

/**
 * Delete user by id
 */
export const destroy = api(
  { expose: true, method: "DELETE", path: "/api/users/:id" },
  async ({ id }: { id: string }): Promise<Response> => {
    try {
      const result = await UserService.delete(id);
      return result;
    } catch (error) {
      throw APIError.aborted(error?.toString() || "Error deleting user");
    }
  },
);
