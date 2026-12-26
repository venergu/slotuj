const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;

export function networkOf(address: string): string {
  if (!address.includes(":")) return address;
  if (address.includes(".")) return address.slice(address.lastIndexOf(":") + 1);

  const [head, tail] = address.toLowerCase().split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const missing = Math.max(0, IPV6_GROUPS - start.length - end.length);
  const groups = [...start, ...Array<string>(missing).fill("0"), ...end];

  return groups
    .slice(0, NETWORK_GROUPS)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}
