export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
  role: "owner" | "admin" | "member" | "viewer";
  tenantId: string;
};

export type AuthTenant = {
  id: string;
  name: string;
  slug: string;
};

export type AuthMeResponse = {
  user: AuthUser;
  tenant: AuthTenant;
};

export type AccessTokenClaims = {
  sub: string;
  tenantId: string;
  email: string;
  role: AuthUser["role"];
};

export type RefreshTokenClaims = {
  sub: string;
  sid: string;
  tenantId: string;
};

