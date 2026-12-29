import { apiFetch } from "./http-client";

// Using the already existing NEXT_PUBLIC_ADMIN_URL which is the OMS url
// e.g., http://localhost:3010/api/v1
const OMS_API_BASE_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3010/api/v1';

export const omsAuthApi = {
  login: async (payload: { email: string; password: string }) => {
    try {
      const data = await apiFetch<any>('/login', {
        method: 'POST',
        body: { ...payload, portal: 'lendgrid' },
        baseUrl: OMS_API_BASE_URL,
        skipCompanyId: true,
      });
      return data?.data; // Based on ResponseFormatter.success(200, 'Login Successful', token) from OMS users.controller.ts
    } catch (error: any) {
      if (typeof error?.message === 'string') {
        try {
          const parsed = JSON.parse(error.message);
          if (parsed?.message) {
            throw new Error(Array.isArray(parsed.message) ? parsed.message[0] : parsed.message);
          }
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message !== error.message && !parseErr.message.includes('JSON')) {
            throw parseErr;
          }
        }
      }
      throw error;
    }
  },
};
