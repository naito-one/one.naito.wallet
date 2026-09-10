import {
  CreateUserDto,
  UpdateUserDto,
  Response,
  UserResponse,
} from "./user.interface";
import { users } from "../db/schema";
import { db } from "../db/database";
import { eq, asc } from "drizzle-orm";
import { getOffset, paginatedData } from "./utils";

const UserService = {
  count: async (): Promise<number> => {
    return db.$count(users)
  },

  // a user row now also carries key material (see db/schema.ts), which Encore's response serialisation cannot represent as JSON. Narrowing to UserDto's declared shape avoids ever returning a raw Buffer over the API.

  create: async (data: CreateUserDto): Promise<UserResponse> => {
    const [user] = await db
      .insert(users)
      .values({
        username: data.username,
        salt: Buffer.from(data.salt, 'base64'),
        authKeyHash: Buffer.from(data.authKey, 'base64'),
        encryptionPublicKey: Buffer.from(data.encryptionPublicKey, 'base64'),
        signingPublicKey: Buffer.from(data.signingPublicKey, 'base64'),
        encryptionPublicKeySignature: Buffer.from(
          data.encryptionPublicKeySignature,
          'base64',
        ),
        keyMethod: data.keyMethod,
      })
      .returning({ id: users.id, username: users.username })
    return {
      success: true,
      result: user,
    }
  },

  update: async (id: string, data: UpdateUserDto): Promise<UserResponse> => {
    const [updateUser] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning({ id: users.id, username: users.username })
    if (!updateUser) {
      return {
        success: false,
        message: 'User not found',
      }
    }
    return {
      success: true,
      result: updateUser,
    }
  },

  find: async (page?: number, limit?: number): Promise<UserResponse> => {
    let pagination: any = undefined
    let result: any[] = []
    if (page && limit) {
      const offset = getOffset(page, limit)
      result = await db
        .select({ id: users.id, username: users.username })
        .from(users)
        .orderBy(asc(users.id)) // order by is mandatory
        .limit(limit)
        .offset(offset)
      const total = await db.$count(users)
      pagination = paginatedData({ size: limit, page, count: total })
    } else {
      result = await db
        .select({ id: users.id, username: users.username })
        .from(users)
    }
    return {
      success: true,
      result,
      pagination,
    }
  },

  findOne: async (id: string): Promise<UserResponse> => {
    const [user] = await db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.id, id))
      .limit(1)
    if (!user) {
      return {
        success: false,
        message: 'User not found',
      }
    }
    return {
      success: true,
      result: user,
    }
  },

  delete: async (id: string): Promise<Response> => {
    const user = await db.delete(users).where(eq(users.id, id)).returning()
    if (!user) {
      return {
        success: false,
        message: 'User not found',
      }
    }
    return {
      success: true,
      result: 'User deleted successfully',
    }
  },
}

export default UserService;
