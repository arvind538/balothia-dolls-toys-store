// Shared event name for "the user must log in first".
export const LOGIN_EVENT = 'bt:login-required';

// Returns true when the user is logged in.
// Otherwise it opens the login popup (through a window event) and returns false.
export function requireLogin(user, detail = {}) {
    if (user) return true;
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(LOGIN_EVENT, { detail }));
    }
    return false;
}