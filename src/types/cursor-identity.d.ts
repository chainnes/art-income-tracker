declare module "../../cursor/identity.js" {
  export type VerifiedIdentity = {
    verified: true;
    sub: string;
    email: string;
    name: string;
    kind: "person" | "key";
    simulated: boolean;
    stage: "production" | "preview";
  };

  export function getIdentity(request: Request): Promise<VerifiedIdentity | { verified: false; reason: string }>;
  export function requireIdentity(request: Request): Promise<VerifiedIdentity | Response>;
}
