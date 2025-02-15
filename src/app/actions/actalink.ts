'use server';

import { getPublicAPI } from '@/lib/public-api-instance';
import type { ActaLinkAuthRequest, ActaLinkAuthResponse } from '@/services/cyphera-api/public';

/**
 * Gets a nonce from ActaLink for SIWE authentication
 */
export async function getNonce(): Promise<string> {
  const api = getPublicAPI();
  return api.getActaLinkNonce();
}

/**
 * Checks if a user exists in ActaLink
 */
export async function checkUserExists(address: string): Promise<boolean> {
  const api = getPublicAPI();
  return api.checkActaLinkUserExists(address);
}

/**
 * Authenticates a user with ActaLink (login or register)
 */
export async function actaLinkAuthenticate(
  data: ActaLinkAuthRequest,
  isLogin: boolean
): Promise<ActaLinkAuthResponse> {
  const api = getPublicAPI();
  return api.authenticateWithActaLink(data, isLogin);
}
