import type { IAuthRepository } from '../../domain/repositories/IAuthRepository';
import type { User } from '../../domain/models/User';
import { useApiClient } from './apiClient'; // Import the composable
import { API_ENDPOINTS } from './endpoints';
import type { ApiResponse } from './types';
import { getErrorMessage } from '../../utils/errors';

type Place = { nameLo: string; nameEn: string } | null;
interface AddressParts { village: string | null; unit: string | null; address: string | null; provinceId: number | null; districtId: number | null; province: Place; district: Place }
export interface TeacherDetails extends AddressParts {
  employeeCode: string;
  gender: 'male' | 'female' | 'other' | null;
  specialization: string | null;
  qualification: string | null;
  hireDate: string | null;
  bankName: string | null;
  bankAccountName: string | null;
  /** Masked: "•••• 7890". */
  bankAccountNumber: string | null;
  homeroomClasses: { classId: number; classNameLo: string; classNameEn: string }[];
}
export interface ParentDetails extends AddressParts {
  occupation: string | null;
  emergencyContact: string | null;
}
export type MyDetails =
  | { portal: 'teacher'; details: TeacherDetails | null }
  | { portal: 'parent'; details: ParentDetails | null }
  | { portal: string | null; details: null };

// Concrete HTTP implementation of the auth repository contract.
// This is the ONLY file that knows about HTTP / $fetch / apiClient.
export class AuthRepository implements IAuthRepository {
  async login(phoneOrEmail: string, password: string, rememberMe = false): Promise<{ token: string; refreshToken: string; user: User }> {
    const apiClient = useApiClient();
    let res: ApiResponse<{ token: string; refreshToken: string; user: User }>;
    try {
      res = await apiClient<{ success: boolean; data: { token: string; refreshToken: string; user: User } }>(
        API_ENDPOINTS.auth.login,
        {
          method: 'POST',
          body: { phoneOrEmail, password, rememberMe },
        }
      );
    } catch (error) {
      // Surface the backend's message (e.g. "Invalid credentials").
      throw new Error(getErrorMessage(error, 'Login failed'), { cause: error });
    }

    if (!res.success) {
      throw new Error(res.message || 'Login failed');
    }

    return { token: res.data.token, refreshToken: res.data.refreshToken, user: res.data.user };
  }

  async getMe(): Promise<User> {
        // Token is injected automatically by useApiClient's onRequest interceptor.
    const apiClient = useApiClient();
    const res = await apiClient<{ success: boolean; data: { user: User } }>(
      API_ENDPOINTS.auth.me,
      { method: 'GET' }
    );

    if (!res.success) {
      throw new Error('Failed to fetch user profile');
    }

    return res.data.user;
  }

  async refresh(refreshToken: string): Promise<{ token: string; refreshToken: string; user: User }> {
    const apiClient = useApiClient();
    const res = await apiClient<{ success: boolean; data: { token: string; refreshToken: string; user: User } }>(
      API_ENDPOINTS.auth.refresh,
      { method: 'POST', body: { refreshToken } }
    );

    if (!res.success) {
      throw new Error('Failed to refresh session');
    }

    return { token: res.data.token, refreshToken: res.data.refreshToken, user: res.data.user };
  }

  /** The school's record of the signed-in teacher or parent (read-only), for the Profile screen. */
  async getMyDetails(): Promise<MyDetails> {
    const res = await useApiClient()<ApiResponse<MyDetails>>(API_ENDPOINTS.auth.myDetails, { method: 'GET' });
    return res.data;
  }

  /** Replaces the signed-in user's own profile photo; returns the updated user. */
  async uploadMyPhoto(file: File): Promise<User> {
    const body = new FormData();
    body.append('photo', file);
    const res = await useApiClient()<ApiResponse<{ user: User }>>(API_ENDPOINTS.auth.myPhoto, { method: 'POST', body });
    return res.data.user;
  }

  /**
   * Saves the signed-in user's own details (names, phone, email, and the personal part of the
   * teacher/parent record); send only what changed. Changing the phone or email (login names)
   * needs currentPassword. Returns the updated user.
   */
  async updateMe(changes: Record<string, unknown>): Promise<User> {
    try {
      const res = await useApiClient()<ApiResponse<{ user: User }>>(API_ENDPOINTS.auth.me, { method: 'PUT', body: changes });
      return res.data.user;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Could not save your profile'), { cause: error });
    }
  }

  /** Removes the signed-in user's own profile photo; returns the updated user. */
  async deleteMyPhoto(): Promise<User> {
    const res = await useApiClient()<ApiResponse<{ user: User }>>(API_ENDPOINTS.auth.myPhoto, { method: 'DELETE' });
    return res.data.user;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      await useApiClient()(API_ENDPOINTS.auth.changePassword, { method: 'POST', body: { currentPassword, newPassword } });
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Could not change the password'), { cause: error });
    }
  }

  /** Sends a reset code to the phone (WhatsApp) or email; succeeds whether or not the account exists. */
  async forgotPassword(identifier: string): Promise<void> {
    try {
      await useApiClient()(API_ENDPOINTS.auth.forgotPassword, { method: 'POST', body: { identifier } });
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Could not send the code'), { cause: error });
    }
  }

  async resetPassword(identifier: string, code: string, newPassword: string): Promise<void> {
    try {
      await useApiClient()(API_ENDPOINTS.auth.resetPassword, { method: 'POST', body: { identifier, code, newPassword } });
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Could not reset the password'), { cause: error });
    }
  }

  async logout(refreshToken?: string | null): Promise<void> {
    // Call logout endpoint; swallow failures — logging out client-side must
    // succeed even if this request fails (offline, server error, etc.), and
    // callers (the auth store) call this without awaiting it, so a rejection
    // here would otherwise surface as an unhandled promise rejection.
    const apiClient = useApiClient();
    try {
      await apiClient<unknown>(API_ENDPOINTS.auth.logout, {
        method: 'POST',
        body: refreshToken ? { refreshToken } : {},
      });
    } catch (error) {
      console.warn('Server logout request failed:', error);
    }
  }
}

// Singleton instance — import this everywhere instead of constructing a new one.
export const authRepository = new AuthRepository();
