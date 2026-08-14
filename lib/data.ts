import type { Account, BookingRecord, CabinSection, Flight, LogEntry } from "./types";

export const BOOKINGS: Record<string, BookingRecord> = {
  KX7T2M: {
    code: "KX7T2M",
    name: "Amara Okonkwo",
    email: "a.okonkwo@gmail.com",
    phone: "+1 (415) 555-0138",
    seat: "14A",
    flight: "ME 412",
    fareClass: "Y",
    ff: "Meridian Club · Gold",
    ffnum: "MC 4471 209",
    dob: "12 Mar 1991",
    doc: "Passport ●●●● 7742",
    checkedIn: true,
  },
  R4J9PL: {
    code: "R4J9PL",
    name: "Daniel Whitfield",
    email: "d.whitfield@northline.co",
    phone: "+1 (212) 555-0197",
    seat: "2D",
    flight: "ME 1187",
    fareClass: "J",
    ff: "Meridian Club · Platinum",
    ffnum: "MC 8802 771",
    dob: "04 Sep 1978",
    doc: "Passport ●●●● 1180",
    checkedIn: true,
  },
  PW3D9K: {
    code: "PW3D9K",
    name: "Amara Okonkwo",
    email: "a.okonkwo@gmail.com",
    phone: "+1 (415) 555-0138",
    seat: "12C",
    flight: "ME 419",
    fareClass: "Y",
    ff: "Meridian Club · Gold",
    ffnum: "MC 4471 209",
    dob: "12 Mar 1991",
    doc: "Passport ●●●● 7742",
    checkedIn: false,
  },
  TQ8M5V: {
    code: "TQ8M5V",
    name: "Priya Raghunathan",
    email: "praghu@studioaxis.io",
    phone: "+1 (650) 555-0142",
    seat: "8C",
    flight: "ME 706",
    fareClass: "W",
    ff: "Meridian Club · Silver",
    ffnum: "MC 3319 546",
    dob: "22 Jan 1986",
    doc: "Passport ●●●● 9053",
    checkedIn: false,
  },
};

export const FLIGHTS: Record<string, Flight> = {
  "ME 412": {
    no: "ME 412",
    from: "SJC",
    fromCity: "San José",
    fromTerm: "Terminal B · Gate 25",
    to: "JFK",
    toCity: "New York",
    toTerm: "Terminal 4",
    dep: "07:45",
    arr: "16:20",
    dur: "5h 35m",
    board: "07:05",
    date: "Tue 18 Aug 2026",
    aircraft: "Airbus A321neo",
    status: "On time",
  },
  "ME 1187": {
    no: "ME 1187",
    from: "SJC",
    fromCity: "San José",
    fromTerm: "Terminal B · Gate 18",
    to: "ORD",
    toCity: "Chicago",
    toTerm: "Terminal 2",
    dep: "06:20",
    arr: "12:30",
    dur: "4h 10m",
    board: "05:45",
    date: "Wed 19 Aug 2026",
    aircraft: "Boeing 737 MAX 8",
    status: "On time",
  },
  "ME 419": {
    no: "ME 419",
    from: "JFK",
    fromCity: "New York",
    fromTerm: "Terminal 4 · Gate B22",
    to: "SJC",
    toCity: "San José",
    toTerm: "Terminal B",
    dep: "18:05",
    arr: "21:50",
    dur: "6h 45m",
    board: "17:25",
    date: "Sun 23 Aug 2026",
    aircraft: "Airbus A321neo",
    status: "Delayed 40m",
  },
  "ME 706": {
    no: "ME 706",
    from: "SJC",
    fromCity: "San José",
    fromTerm: "Terminal A · Gate 12",
    to: "AUS",
    toCity: "Austin",
    toTerm: "Barbara Jordan Terminal",
    dep: "11:10",
    arr: "16:35",
    dur: "3h 25m",
    board: "10:35",
    date: "Thu 20 Aug 2026",
    aircraft: "Airbus A220-300",
    status: "Delayed 25m",
  },
};

/** Cabin layout per aircraft type. */
export const FLEET: Record<string, CabinSection[]> = {
  "Airbus A321neo": [
    {
      cabin: "Meridian First",
      tier: "business",
      rows: [1, 2, 3, 4],
      left: ["A", "C"],
      right: ["D", "F"],
      note: "Flat-recline · 2-2",
      blocks: [
        { kind: "lav", label: "LAV", flex: 1 },
        { kind: "galley", label: "GALLEY", flex: 2.2 },
        { kind: "closet", label: "CLOSET", flex: 1 },
      ],
    },
    {
      cabin: "Premium Select",
      tier: "premium",
      rows: [7, 8, 9],
      left: ["A", "B", "C"],
      right: ["D", "E", "F"],
      note: "Extra legroom · 3-3",
      blocks: [{ kind: "exit", label: "◄  EXIT ROW · OVERWING  ►", flex: 1 }],
    },
    {
      cabin: "Main Cabin",
      tier: "economy",
      rows: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
      left: ["A", "B", "C"],
      right: ["D", "E", "F"],
      note: "Standard pitch · 3-3",
      blocks: [
        { kind: "lav", label: "LAV", flex: 1 },
        { kind: "galley", label: "AFT GALLEY", flex: 2.2 },
        { kind: "lav", label: "LAV", flex: 1 },
      ],
    },
  ],
  "Boeing 737 MAX 8": [
    {
      cabin: "Meridian First",
      tier: "business",
      rows: [1, 2, 3],
      left: ["A", "C"],
      right: ["D", "F"],
      note: "Recliner · 2-2",
      blocks: [
        { kind: "lav", label: "LAV", flex: 1 },
        { kind: "galley", label: "FWD GALLEY", flex: 2.2 },
        { kind: "closet", label: "CLOSET", flex: 1 },
      ],
    },
    {
      cabin: "Premium Select",
      tier: "premium",
      rows: [6, 7, 8],
      left: ["A", "B", "C"],
      right: ["D", "E", "F"],
      note: "Extra legroom · 3-3",
      blocks: [{ kind: "exit", label: "◄  EXIT ROW · OVERWING  ►", flex: 1 }],
    },
    {
      cabin: "Main Cabin",
      tier: "economy",
      rows: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
      left: ["A", "B", "C"],
      right: ["D", "E", "F"],
      note: "Standard pitch · 3-3",
      blocks: [
        { kind: "lav", label: "LAV", flex: 1 },
        { kind: "galley", label: "AFT GALLEY", flex: 2.2 },
        { kind: "lav", label: "LAV", flex: 1 },
      ],
    },
  ],
  "Airbus A220-300": [
    {
      cabin: "Meridian First",
      tier: "business",
      rows: [1, 2, 3],
      left: ["A", "C"],
      right: ["D", "F"],
      note: "Recliner · 2-2",
      blocks: [
        { kind: "lav", label: "LAV", flex: 1 },
        { kind: "galley", label: "FWD GALLEY", flex: 2.6 },
      ],
    },
    {
      cabin: "Premium Select",
      tier: "premium",
      rows: [6, 7, 8],
      left: ["A", "C"],
      right: ["D", "E", "F"],
      note: "Extra legroom · 2-3",
      blocks: [{ kind: "exit", label: "◄  EXIT ROW · OVERWING  ►", flex: 1 }],
    },
    {
      cabin: "Main Cabin",
      tier: "economy",
      rows: [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
      left: ["A", "C"],
      right: ["D", "E", "F"],
      note: "Standard pitch · 2-3",
      blocks: [
        { kind: "lav", label: "LAV", flex: 1 },
        { kind: "galley", label: "AFT GALLEY", flex: 2.6 },
      ],
    },
  ],
};

/** Demo directory. Replace with your real identity provider. */
export const ACCOUNTS: Record<string, Account> = {
  "ops.kim@meridianair.com": {
    email: "ops.kim@meridianair.com",
    role: "admin",
    mfa: "app",
    name: "Kenji Mori",
    codes: [],
  },
  "a.okonkwo@gmail.com": {
    email: "a.okonkwo@gmail.com",
    role: "passenger",
    mfa: "sms",
    name: "Amara Okonkwo",
    codes: ["KX7T2M", "PW3D9K"],
  },
  "d.whitfield@northline.co": {
    email: "d.whitfield@northline.co",
    role: "passenger",
    mfa: "sms",
    name: "Daniel Whitfield",
    codes: ["R4J9PL"],
  },
  "praghu@studioaxis.io": {
    email: "praghu@studioaxis.io",
    role: "passenger",
    mfa: "email",
    name: "Priya Raghunathan",
    codes: ["TQ8M5V"],
  },
};

/**
 * Demo passwords, kept off `Account` on purpose — that object is handed to the
 * client and spread into the session, so a password field there would leak.
 */
export const PASSWORDS: Record<string, string> = {
  "ops.kim@meridianair.com": "kenji-ops-2026",
  "a.okonkwo@gmail.com": "amara-flies-2026",
  "d.whitfield@northline.co": "daniel-flies-2026",
  "praghu@studioaxis.io": "priya-flies-2026",
};

/**
 * Included checked baggage per cabin. Keyed by the cabin `cabinOf` derives from
 * the seat, so the "Main Cabin" entry doubles as the fallback the same way.
 */
export const BAG_ALLOWANCE: Record<string, string> = {
  "Meridian First": "2 included · 32kg each",
  "Premium Select": "1 included · 23kg each",
  "Main Cabin": "First bag chargeable · 23kg each",
};

export const MEAL_OPTIONS = [
  "No meal preselected",
  "Vegetarian (AVML)",
  "Grilled chicken",
  "Pan-seared sea bass",
  "Kosher (KSML)",
];

export const ADDONS_SEED = {
  KX7T2M: { bags: 1, meal: "No meal preselected", lounge: false, wifi: true, priority: false },
  R4J9PL: { bags: 2, meal: "Pan-seared sea bass", lounge: true, wifi: true, priority: true },
  PW3D9K: { bags: 1, meal: "No meal preselected", lounge: false, wifi: false, priority: false },
  TQ8M5V: { bags: 1, meal: "Vegetarian (AVML)", lounge: false, wifi: false, priority: true },
};

export const LOG_SEED: Record<string, LogEntry[]> = {
  KX7T2M: [
    { t: "18 Aug · 06:02", actor: "Amara Okonkwo", role: "Passenger · web check-in", action: "completed check-in", detail: "Boarding pass issued · Group 3", source: "Check-in" },
    { t: "17 Aug · 21:14", actor: "Amara Okonkwo", role: "Passenger · meridianair.com", action: "added full-flight Wi-Fi", detail: "Extras · Wi-Fi enabled", source: "Booking details" },
    { t: "17 Aug · 15:37", actor: "Kenji Mori", role: "Agent · SJC ticket counter", action: "changed seat", detail: "16C → 14A · Main Cabin", source: "Seat map" },
    { t: "12 Aug · 10:08", actor: "Meridian Reservations", role: "System · booking created", action: "created the booking", detail: "ME 412 · Main Cabin · fare class Y", source: "Reservations" },
  ],
  PW3D9K: [
    { t: "12 Aug · 10:09", actor: "Meridian Reservations", role: "System · booking created", action: "created the booking", detail: "ME 419 · Main Cabin · fare class Y", source: "Reservations" },
  ],
  R4J9PL: [
    { t: "18 Aug · 08:20", actor: "Kenji Mori", role: "Agent · SJC ticket counter", action: "updated checked baggage", detail: "1 → 2 checked bags", source: "Booking details" },
    { t: "17 Aug · 19:55", actor: "Daniel Whitfield", role: "Passenger · Meridian app", action: "updated meal preference", detail: "No meal preselected → Pan-seared sea bass", source: "Booking details" },
    { t: "16 Aug · 11:02", actor: "Lena Ortiz", role: "Agent · JFK premium desk", action: "changed seat", detail: "2A → 2D · Meridian First", source: "Seat map" },
    { t: "09 Aug · 14:31", actor: "Meridian Reservations", role: "System · booking created", action: "created the booking", detail: "ME 1187 · Meridian First · fare class J", source: "Reservations" },
  ],
  TQ8M5V: [
    { t: "19 Aug · 17:26", actor: "Priya Raghunathan", role: "Passenger · Meridian app", action: "updated meal preference", detail: "No meal preselected → Vegetarian (AVML)", source: "Booking details" },
    { t: "19 Aug · 09:14", actor: "Marcus Bell", role: "Agent · Meridian call center", action: "added priority boarding", detail: "Extras · Priority boarding enabled", source: "Booking details" },
    { t: "18 Aug · 16:48", actor: "Marcus Bell", role: "Agent · Meridian call center", action: "changed seat", detail: "12F → 8C · Premium Select", source: "Seat map" },
    { t: "15 Aug · 13:40", actor: "Meridian Reservations", role: "System · booking created", action: "created the booking", detail: "ME 706 · Premium Select · fare class W", source: "Reservations" },
  ],
};
