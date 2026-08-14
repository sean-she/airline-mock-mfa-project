export type Role = "admin" | "passenger";
export type MfaMethod = "sms" | "email" | "app";
export type Tier = "business" | "premium" | "economy";
export type SeatStatus = "open" | "taken" | "current" | "selected";

export interface Account {
  email: string;
  role: Role;
  mfa: MfaMethod;
  name: string;
  /** Confirmation code this account owns; agents have none. */
  code: string | null;
  /** Every booking on this account; agents have none. */
  codes?: string[];
}

export interface Session {
  email: string;
  role: Role;
  name: string;
  mfa: MfaMethod;
  code: string | null;
  /** All confirmation codes this account owns; drives /bookings. */
  codes: string[];
  /** Mock one-time passcode for this sign-in attempt; displayed on /verify. */
  otp: string;
  otpExpiresAt: number;
  verified: boolean;
}

export interface Flight {
  no: string;
  from: string;
  fromCity: string;
  fromTerm: string;
  to: string;
  toCity: string;
  toTerm: string;
  dep: string;
  arr: string;
  dur: string;
  board: string;
  date: string;
  aircraft: string;
  status: string;
}

export interface BookingRecord {
  code: string;
  name: string;
  email: string;
  phone: string;
  seat: string;
  flight: string;
  /** Fare class letter only — the cabin is derived from the seat via `cabinOf`. */
  fareClass: string;
  ff: string;
  ffnum: string;
  dob: string;
  doc: string;
  checkedIn: boolean;
}

export interface Addons {
  bags: number;
  meal: string;
  lounge: boolean;
  wifi: boolean;
  priority: boolean;
}

export interface CabinBlock {
  kind: "lav" | "galley" | "closet" | "exit";
  label: string;
  flex: number;
}

export interface CabinSection {
  cabin: string;
  tier: Tier;
  rows: number[];
  left: string[];
  right: string[];
  note: string;
  blocks: CabinBlock[];
}

export interface LogEntry {
  t: string;
  actor: string;
  role: string;
  action: string;
  detail: string;
  source: string;
}

/** A booking joined with its flight, resolved seat and derived cabin. */
export interface BookingView extends Omit<BookingRecord, "flight"> {
  flight: Flight;
  cabin: string;
  checkedInLabel: string;
  addons: Addons;
  layout: CabinSection[];
}

export interface BookingSummary {
  code: string;
  name: string;
  route: string;
  sub: string;
  status: string;
  delayed: boolean;
}

/** A passenger-facing row on /bookings. */
export interface TripSummary {
  code: string;
  route: string;
  when: string;
  sub: string;
  status: string;
  delayed: boolean;
}

export interface Actor {
  name: string;
  role: string;
}
