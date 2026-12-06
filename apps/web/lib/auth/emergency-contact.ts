import "server-only";
import { safeDecrypt } from "@/lib/chat/queries";

export interface EmergencyContact {
  name: string;
  relation: string;
  phone: string;
}

export const EMPTY_EMERGENCY_CONTACT: EmergencyContact = { name: "", relation: "", phone: "" };

/** Reads the encrypted JSON saved in StudentProfile.emergencyContact. Returns an empty contact when none is saved. */
export function parseEmergencyContact(stored: string | null | undefined): EmergencyContact {
  if (!stored) return EMPTY_EMERGENCY_CONTACT;
  try {
    const v = JSON.parse(safeDecrypt(stored)) as Partial<EmergencyContact>;
    return { name: v.name ?? "", relation: v.relation ?? "", phone: v.phone ?? "" };
  } catch {
    return EMPTY_EMERGENCY_CONTACT;
  }
}
