/** True for a domain itself and its subdomains, but not for look-alikes such as `codechef.com.evil.com`. */
export function isOnDomain(hostname: string, ...domains: string[]): boolean {
  const host = hostname.toLowerCase();
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}
