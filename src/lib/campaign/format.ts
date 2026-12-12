/** GABC…WXYZ: suficiente para reconocer la cuenta sin llenar la pantalla. */
export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
