/**
 * Unified Address Formatter
 * Formats any raw address (string, object with house_no/street/city/country/pincode, array, or JSON)
 * into a single, cohesive, readable address string.
 * Deduplicates redundant tokens and prevents SQL-like fragmented fields or "[object Object]".
 */
export function formatFullAddress(rawAddr) {
  if (!rawAddr || rawAddr === "-") return "-";

  if (typeof rawAddr === "string") {
    let str = rawAddr.trim();
    if (!str || str === "-") return "-";
    // Detect and parse JSON-encoded address objects
    if ((str.startsWith("{") && str.endsWith("}")) || (str.startsWith("[") && str.endsWith("]"))) {
      try {
        const parsed = JSON.parse(str);
        if (typeof parsed === "object" && parsed !== null) {
          return formatFullAddress(parsed);
        }
      } catch (e) {}
    }
    const tokens = [];
    str
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((tok) => {
        const lower = tok.toLowerCase();
        if (!tokens.some((t) => t.toLowerCase() === lower)) {
          tokens.push(tok);
        }
      });
    return tokens.join(", ") || "-";
  }

  if (typeof rawAddr === "object" && rawAddr !== null) {
    if (Array.isArray(rawAddr)) {
      return (
        rawAddr
          .map((x) => formatFullAddress(x))
          .filter((x) => x && x !== "-")
          .join(", ") || "-"
      );
    }

    const {
      house_no,
      houseNo,
      street_number,
      street,
      address,
      landmark,
      area,
      city,
      town,
      state,
      province,
      region,
      pincode,
      postal_code,
      postalCode,
      zip,
      country,
      country_name,
      countryName,
    } = rawAddr;

    const parts = [
      house_no || houseNo || street_number,
      address || street,
      landmark || area,
      city || town,
      state || province || region,
      pincode || postal_code || postalCode || zip,
      country || country_name || countryName,
    ];

    const tokens = [];
    parts.forEach((part) => {
      if (!part || typeof part !== "string") return;
      part
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((tok) => {
          const lower = tok.toLowerCase();
          if (!tokens.some((t) => t.toLowerCase() === lower)) {
            tokens.push(tok);
          }
        });
    });

    if (tokens.length === 0) {
      for (const [k, v] of Object.entries(rawAddr)) {
        if (
          typeof v === "string" &&
          v.trim() &&
          !["_id", "id", "lat", "long", "type", "username", "phone", "mobile"].includes(k)
        ) {
          v.split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((tok) => {
              const lower = tok.toLowerCase();
              if (!tokens.some((t) => t.toLowerCase() === lower)) {
                tokens.push(tok);
              }
            });
        }
      }
    }

    return tokens.join(", ") || "-";
  }

  return String(rawAddr).trim() || "-";
}

export default formatFullAddress;

