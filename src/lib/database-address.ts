export function withoutPooler(address: string): string {
  return address.replace("-pooler.", ".");
}

export function readDatabaseAddress(address: string | undefined): string | undefined {
  return address?.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}
