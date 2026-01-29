/**
 * User API service (aligned with Android WhatsAppUserService.kt).
 * Android: Retrofit interface injected via Hilt; web: module that wraps api (Axios).
 */

import type { User } from '../types';
import api from './api';

/** Response shape from /user (list) */
export interface GetUsersResponse {
  success?: boolean;
  data?: User[];
}

/** Response shape from /user/profile (update) */
export interface UpdateProfileResponse {
  success?: boolean;
  data?: User;
  user?: User;
}

/**
 * Fetch all users (excluding current user is done by caller).
 * Android: WhatsAppUserService.getUsers() or similar.
 */
export async function getUsers(): Promise<User[]> {
  const response = await api.get<GetUsersResponse>('/user');
  const data = response.data?.data ?? response.data;
  return Array.isArray(data) ? data : [];
}

/**
 * Update current user profile.
 * Android: WhatsAppUserService.updateProfile() or similar.
 */
export async function updateProfile(profileData: Partial<User>): Promise<User> {
  const response = await api.put<UpdateProfileResponse>('/user/profile', profileData);
  const updated = response.data?.data ?? response.data?.user;
  if (!updated) throw new Error('Invalid profile update response');
  return updated;
}

const userService = {
  getUsers,
  updateProfile,
};

export default userService;
