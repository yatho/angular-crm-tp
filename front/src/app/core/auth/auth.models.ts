export interface Credentials {
  email: string;
  password: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
}

/** Shape of the `POST /auth/login` response. */
export interface AuthResponse {
  token: string;
  user: User;
}

/** What we keep (in sessionStorage) to restore the session after a page reload. */
export interface Session {
  token: string;
  user: User;
}
