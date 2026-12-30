import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/services/api.service';

// Test support: replaces the network under axios, so services and hooks run for real.

export interface FakeApiCall {
  method: string;
  path: string;
  queryParameters: Record<string, unknown>;
  body: unknown;
}

export type FakeApiReply = { status: number; body?: unknown } | 'network-failure';

export type FakeApiResponder = (call: FakeApiCall) => FakeApiReply | Promise<FakeApiReply>;

export function installFakeApi(respond: FakeApiResponder): FakeApiCall[] {
  const receivedCalls: FakeApiCall[] = [];

  apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const call: FakeApiCall = {
      method: (config.method ?? 'get').toUpperCase(),
      path: config.url ?? '',
      queryParameters: JSON.parse(JSON.stringify(config.params ?? {})),
      body: typeof config.data === 'string' ? JSON.parse(config.data) : undefined,
    };
    receivedCalls.push(call);

    const reply = await respond(call);
    if (reply === 'network-failure') {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
    }

    const response = {
      data: reply.body,
      status: reply.status,
      statusText: String(reply.status),
      headers: {},
      config,
    };
    if (reply.status >= 400) {
      throw new AxiosError('Request failed', AxiosError.ERR_BAD_RESPONSE, config, null, response);
    }
    return response;
  };

  return receivedCalls;
}
