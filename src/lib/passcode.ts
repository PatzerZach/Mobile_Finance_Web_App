function bytesToHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function makeSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashPasscode(passcode: string, salt = makeSalt()): Promise<{ hash: string; salt: string }> {
  const payload = new TextEncoder().encode(`${salt}:${passcode}`);
  const digest = await crypto.subtle.digest("SHA-256", payload);
  return { hash: bytesToHex(digest), salt };
}

export async function verifyPasscode(passcode: string, hash: string, salt: string): Promise<boolean> {
  const result = await hashPasscode(passcode, salt);
  return result.hash === hash;
}
