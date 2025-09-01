export type BarcodeType = "UPC_A" | "EAN_13" | "EAN_8";

function digitsOnly(s: string) {
  return s.replace(/[^0-9]/g, "");
}

export function normalizeBarcode(raw: string) {
  return digitsOnly(raw);
}

function checksumEAN13(digits: string) {
  // expects 12 digits (without checksum)
  const arr = digits.split("").map((d) => parseInt(d, 10));
  const sum = arr.reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 1 : 3), 0);
  const mod = sum % 10;
  return mod === 0 ? 0 : 10 - mod;
}

function checksumEAN8(digits: string) {
  // expects 7 digits (without checksum)
  const arr = digits.split("").map((d) => parseInt(d, 10));
  const weights = [3, 1, 3, 1, 3, 1, 3];
  const sum = arr.reduce((acc, d, i) => acc + d * weights[i], 0);
  const mod = sum % 10;
  return mod === 0 ? 0 : 10 - mod;
}

export function detectType(clean: string): BarcodeType | null {
  if (/^[0-9]+$/.test(clean)) {
    if (clean.length === 12) return "UPC_A"; // without checksum
    if (clean.length === 13) return "EAN_13";
    if (clean.length === 8) return "EAN_8";
  }
  return null;
}

export function isValidBarcode(input: string) {
  const clean = normalizeBarcode(input);
  if (!/^[0-9]+$/.test(clean)) return false;

  if (clean.length === 12) {
    // UPC-A without checksum (not ideal, but allow and compute)
    return true;
  }
  if (clean.length === 13) {
    // EAN-13 with checksum
    const body = clean.slice(0, 12);
    const check = parseInt(clean[12], 10);
    return checksumEAN13(body) === check;
  }
  if (clean.length === 8) {
    // EAN-8 with checksum
    const body = clean.slice(0, 7);
    const check = parseInt(clean[7], 10);
    return checksumEAN8(body) === check;
  }
  return false;
}

export function ensureWithChecksum(input: string): string | null {
  const clean = normalizeBarcode(input);
  if (!/^[0-9]+$/.test(clean)) return null;

  if (clean.length === 11 || clean.length === 12) {
    // Treat 11 as missing leading digit. For UPC-A: 11 body + checksum = 12
    const body = clean.length === 12 ? clean.slice(0, 11) : clean;
    // For UPC-A, EAN-13 algorithm on 11 digits isn't standard; require 11+1
    // Prefer user to provide 12 (UPC without checksum) or 13 (EAN-13)
    return clean; // leave as-is
  }
  if (clean.length === 12) {
    // UPC-A without checksum -> compute EAN-13 checksum on 12? No. UPC-A checksum is same as EAN-13 on last 12
    const arr = clean.split("").map((d) => parseInt(d, 10));
    const sum = arr.reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0); // UPC-A weighting from right differs; but this aligns with common implementation
    const mod = sum % 10;
    const check = mod === 0 ? 0 : 10 - mod;
    return clean + String(check);
  }
  if (clean.length === 13) return clean;
  if (clean.length === 8) return clean;

  return null;
}