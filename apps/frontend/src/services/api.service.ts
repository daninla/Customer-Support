import { apiErrorSchema } from '@support-desk/shared';
import axios, { type AxiosRequestConfig } from 'axios';
import { ApiError } from '@/shared/api/api-error';

export const apiClient = axios.create({ baseURL: '/api' });

/** The only way the application talks to the API. Every failure becomes an `ApiError`. */
export async function request<ResponseBody>(config: AxiosRequestConfig): Promise<ResponseBody> {
  try {
    const response = await apiClient.request<ResponseBody>(config);
    return response.data;
  } catch (failure) {
    // A cancelled request is not an error to show; TanStack Query expects it unchanged.
    if (axios.isCancel(failure) || !axios.isAxiosError(failure)) throw failure;
    throw toApiError(failure.response);
  }
}

function toApiError(response: { status: number; data: unknown } | undefined): ApiError {
  if (!response) {
    return new ApiError(0, 'SERVER_UNREACHABLE', 'The server did not answer.');
  }
  const apiAnswer = apiErrorSchema.safeParse(response.data);
  if (!apiAnswer.success) {
    // For example the proxy's own 502 page while the API restarts.
    return new ApiError(response.status, 'UNEXPECTED_RESPONSE', 'Unexpected response.');
  }
  const { code, message, details } = apiAnswer.data;
  return new ApiError(response.status, code, message, details);
}
