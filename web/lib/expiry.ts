/** True once the API's access token (exp, in seconds) has run out. */
export const apiTokenExpired = (token: { apiExpires?: number }) => !token.apiExpires || Date.now() >= token.apiExpires * 1000;
