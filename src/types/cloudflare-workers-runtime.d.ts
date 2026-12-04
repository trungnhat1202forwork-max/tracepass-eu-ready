/** Cloudflare runtime module; imported lazily so Node.js CI still runs. */
declare module "cloudflare:workers" {
  export const env: Record<string,unknown>;
}
