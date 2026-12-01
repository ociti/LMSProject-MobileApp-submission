import { Platform } from 'react-native';

const API_HOST =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? window.location.hostname
    : '172.31.214.213';

export const API_BASE_URL = `http://${API_HOST}/lms_backend`;

async function requestLms(endpoint, options) {
  let response;
  const [path, query] = endpoint.split('?');
  const url = `${API_BASE_URL}/${path}.php${query ? `?${query}` : ''}`;

  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      ...options,
    });
  } catch (requestError) {
    const detail =
      requestError instanceof Error ? requestError.message : String(requestError);
    throw new Error(
      `Cannot reach the LMS server. Make sure your phone and PC are on the same Wi-Fi, Apache is running, and your firewall allows connections. ${detail}`
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      `The LMS server returned an invalid response (HTTP ${response.status}).`
    );
  }

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || `The request failed (HTTP ${response.status}).`
    );
  }

  return result;
}

export function postLmsRequest(endpoint, payload) {
  return requestLms(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getLmsRequest(endpoint) {
  return requestLms(endpoint, {
    method: 'GET',
  });
}
