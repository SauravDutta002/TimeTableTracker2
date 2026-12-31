// ---------------------------------------------------------------------------
// HARDCODED TIMETABLE DATA
// Transcribed from the real college timetable screenshots.
// Each day is an array of 8 slots that map 1:1 to PERIODS below.
// type: "class" | "lab" | "free" | "off"
// ---------------------------------------------------------------------------

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const PERIODS = [
  { start: "09:30", end: "10:20" },
  { start: "10:20", end: "11:10" },
  { start: "11:10", end: "12:00" },
  { start: "12:00", end: "12:50" },
  { start: "12:50", end: "13:40" },
  { start: "13:40", end: "14:30" },
  { start: "14:30", end: "15:20" },
  { start: "15:20", end: "16:10" },
];

const FREE = { subject: "Free Period", room: "", faculty: "", type: "free" };

// session-type letter -> P (Practical) = lab, L (Lecture) / T (Tutorial) = class
function cls(subject, faculty, room) {
  return { subject, faculty, room, type: "class" };
}
function lab(subject, faculty, room) {
  return { subject, faculty, room, type: "lab" };
}

export const PEOPLE = {
  you: {
    id: "you",
    name: "Saurav",
    shortName: "Saurav",
    initials: "S",
    gradient: "from-[#E6DAC3] to-[#D5C7AB]",
    ring: "#8C9B86",
    schedule: {
      Mon: [
        cls("24CSH-306", "Geetanjali", "Block-B3-307"),
        cls("24CST-307", "Staff", "Block-B3-307"),
        lab("24CSH-306", "Geetanjali", "Block-B3-402-A"),
        lab("24CSH-306", "Geetanjali", "Block-B3-402-A"),
        FREE,
        FREE,
        lab("24CSP-310", "Yukta", "Block-B3-507"),
        lab("24CSP-310", "Yukta", "Block-B3-507"),
      ],
      Tue: [
        lab("24CSH-307", "Megha Sharma", "Block-B3-402"),
        lab("24CSH-307", "Megha Sharma", "Block-B3-402"),
        cls("24CST-307", "Staff", "Block-B3-307"),
        FREE,
        cls("24TDT-362", "Imran Khan", "Block-B3-307"),
        cls("24TDT-362", "Imran Khan", "Block-B3-307"),
        lab("24CSH-335", "Rahul Durgapal", "Block-B3-508"),
        lab("24CSH-335", "Rahul Durgapal", "Block-B3-508"),
      ],
      Wed: [
        cls("24CSH-307", "Megha Sharma", "Block-B3-307"),
        cls("24CSH-351", "Namrta Tanwar", "Block-B3-307"),
        cls("24CST-307", "Staff", "Block-B3-307"),
        FREE,
        cls("24CSH-335", "Rahul Durgapal", "Block-B3-307"),
        cls("24CSH-306", "Geetanjali", "Block-B3-307"),
        FREE,
        FREE,
      ],
      Thu: [
        lab("24CSH-351", "Charnpreet Kaur", "Block-B3-512"),
        lab("24CSH-351", "Charnpreet Kaur", "Block-B3-512"),
        lab("24CSP-309", "Harshal Jain", "Block-B3-511"),
        lab("24CSP-309", "Harshal Jain", "Block-B3-511"),
        FREE,
        cls("24CSH-306", "Geetanjali", "Block-B3-307"),
        FREE,
        FREE,
      ],
      Fri: [
        lab("24TDP-361", "Bani Dhaul", "Block-B3-101"),
        lab("24TDP-361", "Bani Dhaul", "Block-B3-101"),
        cls("24CSH-351", "Namrta Tanwar", "Block-B3-307"),
        FREE,
        FREE,
        lab("24CSH-335", "Rahul Durgapal", "Block-B3-508"),
        lab("24CSH-335", "Rahul Durgapal", "Block-B3-508"),
        FREE,
      ],
      Sat: [
        lab("24CSR-308", "Staff", "Block-B3-676"),
        cls("24GPT-221", "Staff", "Block-B3-121"),
        FREE,
        FREE,
        FREE,
        FREE,
        FREE,
        FREE,
      ],
    },
  },
  friend: {
    id: "friend",
    name: "Parvaaz",
    shortName: "Parvaaz",
    initials: "P",
    gradient: "from-[#C5D0CB] to-[#A4B6AF]",
    ring: "#627D77",
    schedule: {
      Mon: [
        cls("24CST-307", "Vanshika", "Block-C2-502"),
        lab("24CSH-306", "Komal", "Block-C2-502"),
        lab("24CSH-306", "Komal", "Block-C2-502"),
        FREE,
        FREE,
        cls("24CSH-351", "Vishal Sharma", "Block-C2-502"),
        cls("24CSH-306", "Sweksha Srivastava", "Block-C2-502"),
        FREE,
      ],
      Tue: [
        lab("24CSP-309", "MD Tauseef", "Block-C2-502"),
        lab("24CSP-309", "MD Tauseef", "Block-C2-502"),
        lab("24CSH-352", "Md Shadab Azam Ansari", "Block-C2-502"),
        lab("24CSH-352", "Md Shadab Azam Ansari", "Block-C2-502"),
        FREE,
        lab("24TDP-361", "Rhythm Sunia", "Block-C2-306"),
        lab("24TDP-361", "Rhythm Sunia", "Block-C2-306"),
        cls("24CSH-352", "Shailja Saini", "Block-C2-502"),
      ],
      Wed: [
        cls("24CSH-306", "Sweksha Srivastava", "Block-C2-502"),
        cls("24CSH-351", "Vishal Sharma", "Block-C2-502"),
        lab("24CSH-351", "Vishal Sharma", "Block-C2-502"),
        lab("24CSH-351", "Vishal Sharma", "Block-C2-502"),
        FREE,
        cls("24CSH-307", "Amit Majumder", "Block-C2-502"),
        FREE,
        lab("24CSR-308", "Staff", "Block-C2-405"),
      ],
      Thu: [
        lab("24CSH-307", "Rahul Singh", "Block-C2-306"),
        lab("24CSH-307", "Rahul Singh", "Block-C2-306"),
        FREE,
        cls("24CSH-352", "Shailja Saini", "Block-C2-502"),
        FREE,
        cls("24CST-307", "Vanshika", "Block-C2-502"),
        FREE,
        FREE,
      ],
      Fri: [
        cls("24CST-307", "Vanshika", "Block-C2-502"),
        cls("24CSH-306", "Sweksha Srivastava", "Block-C2-502"),
        lab("24CSP-310", "Gaurav Kumar Sen", "Block-C2-502"),
        lab("24CSP-310", "Gaurav Kumar Sen", "Block-C2-502"),
        FREE,
        cls("24TDT-362", "Karan Gupta", "Block-C2-502"),
        cls("24TDT-362", "Karan Gupta", "Block-C2-502"),
        FREE,
      ],
      Sat: [
        cls("24GPT-221", "Staff", "Block-C2-501"),
        FREE,
        FREE,
        FREE,
        FREE,
        FREE,
        FREE,
        FREE,
      ],
    },
  },
};
