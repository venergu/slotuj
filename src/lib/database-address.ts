export function readDatabaseAddress(address: string | undefined): string | undefined {
  return address?.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}
