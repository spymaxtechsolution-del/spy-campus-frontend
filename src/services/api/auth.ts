import { apiClient, type ApiEnvelope } from "./client";

export interface LoginResponseData {
  token: string;
  schoolId: string;
}

/** POST /auth/login — admin login against the real backend. */
export function login(email: string, password: string) {
  return apiClient.post<ApiEnvelope<LoginResponseData>>("/auth/login", {
    email,
    password,
  });
}

/** POST /auth/logout — requires Authorization: Bearer <token> (added by the interceptor). */
export function logout() {
  return apiClient.post<ApiEnvelope<null>>("/auth/logout");
}
