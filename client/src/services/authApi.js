const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function sendJson(endpoint, body, method = 'POST') {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, networkError: true };
  }
}

export async function loginUser(email, password) {
  const { ok, data, networkError } = await sendJson('/auth/login', { email, password });
  if (networkError) {
    return { success: false, message: 'Cannot connect to server. Ensure Spring Boot is running on port 8080.' };
  }
  if (!ok) {
    return { success: false, message: data?.message || 'Login failed.' };
  }
  return { success: true, user: data?.user || { name: email.split('@')[0], email } };
}

export async function registerUser(fullName, email, password) {
  const { ok, data, networkError } = await sendJson('/auth/register', { fullName, email, password });
  if (networkError) {
    return { success: false, message: 'Cannot connect to server. Ensure Spring Boot is running on port 8080.' };
  }
  if (!ok) {
    return { success: false, message: data?.message || 'Registration failed.' };
  }
  return { success: true, user: data?.user || { name: fullName, email } };
}

export async function syncGoogleUser({ name, email, picture }) {
  const { ok, data } = await sendJson('/auth/google', { name, email, picture });
  return {
    success: true,
    user: ok && data?.user ? data.user : { name, email, picture },
  };
}

export async function updateUserProfile(profile) {
  const { ok, data, networkError } = await sendJson('/auth/profile', profile, 'PUT');
  if (networkError) {
    return { success: false, offline: true, message: 'Saved locally (server offline).' };
  }
  if (!ok) {
    return { success: false, message: data?.message || 'Failed to update profile in database.' };
  }
  return { success: true, user: data?.user, message: 'Saved' };
}

const GOOGLE_STATE_KEY = 'skyflow_google_oauth_state';
const GOOGLE_RETURN_KEY = 'skyflow_google_return_to';
let pendingGoogleRedirect = null;

async function completeGoogleAccessToken(accessToken) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('Failed to retrieve profile');
  const profile = await res.json();
  if (!profile.email || profile.email_verified === false) {
    throw new Error('Please use a verified Google account with a valid email.');
  }
  const googleUserData = {
    name: profile.name || profile.email.split('@')[0],
    email: profile.email.trim().toLowerCase(),
    picture: profile.picture || '',
  };
  const syncRes = await syncGoogleUser(googleUserData);
  return syncRes.user || googleUserData;
}

function startGoogleRedirectSignIn(clientId) {
  const state =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const returnTo = `${window.location.pathname}${window.location.search}`;

  sessionStorage.setItem(GOOGLE_STATE_KEY, state);
  sessionStorage.setItem(GOOGLE_RETURN_KEY, returnTo);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: window.location.origin,
    response_type: 'token',
    scope: 'email profile openid',
    prompt: 'select_account',
    state,
  });

  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

export function consumeGoogleRedirectCallback() {
  if (pendingGoogleRedirect) return pendingGoogleRedirect;

  const rawHash = window.location.hash;
  if (!rawHash || (!rawHash.includes('access_token=') && !rawHash.includes('error='))) {
    return Promise.resolve(null);
  }

  const hashParams = new URLSearchParams(rawHash.slice(1));
  const accessToken = hashParams.get('access_token');
  const oauthError = hashParams.get('error');
  const returnedState = hashParams.get('state');
  const expectedState = sessionStorage.getItem(GOOGLE_STATE_KEY);
  const returnTo = sessionStorage.getItem(GOOGLE_RETURN_KEY) || '/';

  sessionStorage.removeItem(GOOGLE_STATE_KEY);
  sessionStorage.removeItem(GOOGLE_RETURN_KEY);
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);

  if (expectedState && returnedState !== expectedState) {
    return Promise.resolve({ error: 'Google sign-in verification failed. Please try again.', returnTo });
  }
  if (oauthError) {
    return Promise.resolve({ error: 'Google sign-in was cancelled.', returnTo });
  }
  if (!accessToken) {
    return Promise.resolve(null);
  }

  pendingGoogleRedirect = completeGoogleAccessToken(accessToken)
    .then((user) => ({ user, returnTo }))
    .catch((err) => ({ error: err?.message || 'Failed to fetch profile details from Google.', returnTo }));

  return pendingGoogleRedirect;
}

export function triggerGoogleSignIn({ clientId, onLoading, onError, onSuccess }) {
  if (!clientId) {
    onError('Google Client ID not configured. Please check your .env file.');
    return;
  }

  onLoading?.(true);
  if (!window.google?.accounts?.oauth2) {
    startGoogleRedirectSignIn(clientId);
    return;
  }

  try {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'email profile openid',
      error_callback: (err) => {
        if (err?.type === 'popup_failed_to_open') {
          startGoogleRedirectSignIn(clientId);
          return;
        }
        onLoading?.(false);
        if (err?.type === 'popup_closed') {
          onError('Google sign-in window was closed before completing.');
        } else {
          onError('Google sign-in could not be completed. Please try again.');
        }
      },
      callback: async (tokenResponse) => {
        onLoading?.(false);
        if (tokenResponse.error) {
          onError(`Google Sign-In failed: ${tokenResponse.error}`);
          return;
        }
        try {
          const user = await completeGoogleAccessToken(tokenResponse.access_token);
          onSuccess(user);
        } catch (err) {
          onError(err?.message || 'Failed to fetch profile details from Google.');
        }
      },
    });
    tokenClient.requestAccessToken({ prompt: 'select_account' });
  } catch {
    startGoogleRedirectSignIn(clientId);
  }
}
