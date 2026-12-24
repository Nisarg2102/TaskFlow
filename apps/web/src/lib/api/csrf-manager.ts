export class CsrfTokenManager {
  #token: string | null = null;

  getToken(): string | null {
    return this.#token;
  }

  setToken(token: string | null): void {
    this.#token = token && token.trim().length > 0 ? token.trim() : null;
  }

  clear(): void {
    this.#token = null;
  }

  applyResponseHeaders(headers: Headers): void {
    const headerToken = headers.get('x-csrf-token');
    if (headerToken && headerToken.trim().length > 0) {
      this.#token = headerToken.trim();
    }
  }
}
