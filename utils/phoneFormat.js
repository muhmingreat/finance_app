import { parsePhoneNumberFromString } from "libphonenumber-js";

export const formatPhone = (phone) => {
  try {
    const parsed = parsePhoneNumberFromString(phone, "NG");
    if (!parsed) return { intl: null, local: null };

    return {
      intl: parsed.number, 
      local: parsed.formatNational().replace(/\s+/g, ""), 
    };
  } catch {
    return { intl: null, local: null };
  }
};
