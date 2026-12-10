export const DIRECTORY_CONTACTS = [
  // Administration & Attendants
  {
    id: "1",
    category: "ADMINISTRATION",
    role_title: "Warden, JCB Hostel",
    person_name: "Dr. Rohit Kumar",
    phone_number: "",
    shift_or_room: "Hostel Office",
  },
  {
    id: "2",
    category: "ATTENDANT",
    role_title: "Morning Attendant",
    person_name: "Sumit Kumar",
    phone_number: "9873441365",
    shift_or_room: "8:00 AM – 4:00 PM (Rest: Sun)",
  },
  {
    id: "3",
    category: "ATTENDANT",
    role_title: "Day Reliever",
    person_name: "Manoj Hooda",
    phone_number: "9953142128",
    shift_or_room: "8:00 AM – 4:00 PM",
  },
  {
    id: "4",
    category: "ATTENDANT",
    role_title: "Night Attendant",
    person_name: "J.P. Pandey",
    phone_number: "8587087148",
    shift_or_room: "4:00 PM – 12:00 AM (Rest: Tue)",
  },
  {
    id: "5",
    category: "ATTENDANT",
    role_title: "Night Reliever",
    person_name: "Surender Sharma",
    phone_number: "8527872896",
    shift_or_room: "Night Shift",
  },

  // Maintenance & Emergency
  {
    id: "6",
    category: "MAINTENANCE",
    role_title: "Electrical Complaint Line",
    person_name: "General Electrical",
    phone_number: "9717493649",
    shift_or_room: "24/7 Helpline",
  },
  {
    id: "7",
    category: "MAINTENANCE",
    role_title: "Electrician (Day)",
    person_name: "Muktadar Ali",
    phone_number: "7660360361",
    shift_or_room: "9:00 AM – 5:00 PM (Rest: Sat)",
  },
  {
    id: "8",
    category: "MAINTENANCE",
    role_title: "Electrician (Night)",
    person_name: "Ramdas",
    phone_number: "7503534743",
    shift_or_room: "10:00 PM – 6:00 AM (Rest: Tue)",
  },
  {
    id: "9",
    category: "MAINTENANCE",
    role_title: "Plumber",
    person_name: "Ranbir Singh",
    phone_number: "8800360511",
    shift_or_room: "Plumbing Maintenance",
  },
  {
    id: "10",
    category: "MAINTENANCE",
    role_title: "Water Cooler Technician",
    person_name: "Sandeep Kumar",
    phone_number: "9212262726",
    shift_or_room: "RO & Coolers",
  },
  {
    id: "11",
    category: "MAINTENANCE",
    role_title: "Wi-Fi / CT Cable",
    person_name: "Internet Support",
    phone_number: "8585978383",
    shift_or_room: "Network & LAN",
  },
  {
    id: "12",
    category: "MAINTENANCE",
    role_title: "Emergency / Monkey Control",
    person_name: "Campus Control",
    phone_number: "8448704087",
    shift_or_room: "Emergency Response",
  },

  // Student Council (2026-27)
  {
    id: "13",
    category: "STUDENT_COUNCIL",
    role_title: "President",
    person_name: "Mr. Dheeraj",
    phone_number: "9760964865",
    shift_or_room: "Room 210 • 24/CS/160",
  },
  {
    id: "14",
    category: "STUDENT_COUNCIL",
    role_title: "Vice-President",
    person_name: "Mr. Piyush",
    phone_number: "8000470958",
    shift_or_room: "Room 338 • 24/BT/48",
  },
  {
    id: "15",
    category: "STUDENT_COUNCIL",
    role_title: "General Secretary",
    person_name: "Mr. Jatin Gupta",
    phone_number: "9034602219",
    shift_or_room: "Room 208 • 24/EE/123",
  },
  {
    id: "16",
    category: "STUDENT_COUNCIL",
    role_title: "Mess Secretary",
    person_name: "Mr. Ayush Thakur",
    phone_number: "7838004887",
    shift_or_room: "Room 225 • 24/CS/128",
  },
  {
    id: "17",
    category: "STUDENT_COUNCIL",
    role_title: "Cultural and Soft Skills Secretary",
    person_name: "Mr. Lokesh Sharma",
    phone_number: "9704457475",
    shift_or_room: "Room 328 • 24/EP/057",
  },
  {
    id: "18",
    category: "STUDENT_COUNCIL",
    role_title: "Sports Secretary",
    person_name: "Mr. Harshit Yadav",
    phone_number: "7701868227",
    shift_or_room: "Room 314 • 24/CS/203",
  },
  {
    id: "19",
    category: "STUDENT_COUNCIL",
    role_title: "Academic and Career Secretary",
    person_name: "Mr. Kishlay",
    phone_number: "8368139841",
    shift_or_room: "Room 331 • 24/EE/136",
  },
  {
    id: "20",
    category: "STUDENT_COUNCIL",
    role_title: "Technical Events Secretary",
    person_name: "Mr. Pratyaksh Semwal",
    phone_number: "7906925732",
    shift_or_room: "Room 129 • 25/CS/317",
  },
  {
    id: "21",
    category: "STUDENT_COUNCIL",
    role_title: "Environment and Sustainability Secretary",
    person_name: "Mr. Harshit Kumar",
    phone_number: "9065848200",
    shift_or_room: "Room 207 • 24/EN/025",
  },
  {
    id: "22",
    category: "STUDENT_COUNCIL",
    role_title: "Social Media Publication and Communications Secretary",
    person_name: "Mr. Animesh Aggarwal",
    phone_number: "8800406466",
    shift_or_room: "Room 238 • 25/CS/043",
  },
];

export const STUDENT_COUNCIL = DIRECTORY_CONTACTS.filter(
  (c) => c.category === "STUDENT_COUNCIL",
);

export const MAINTENANCE_CONTACTS = DIRECTORY_CONTACTS.filter(
  (c) => c.category === "MAINTENANCE",
);

export const HOSTEL_STAFF = DIRECTORY_CONTACTS.filter(
  (c) => c.category === "ATTENDANT" || c.category === "ADMINISTRATION",
);

export const WHATSAPP_COMMUNITY_URL =
  "https://chat.whatsapp.com/ILNjYvxkNI6FGdgkomf5NK?s=cl&p=a&iam=2";

export const HOSTEL_FAQS = [
  {
    id: "f1",
    question: "How do I report a room or washroom issue?",
    answer:
      "Tap 'Report an Issue' or open the Feed tab and use the floating upload button, sign in with your DTU Google account or email, choose your floor (Ground, First, or Common Area), enter the exact spot, and upload one clear photo.",
  },
  {
    id: "f2",
    question: "What do the changing colors on the issue timer mean?",
    answer:
      "Every issue runs a live elapsed clock: Green (0–12h) is normal active time, Amber (12–36h) signals pending attention, Orange (36–48h) marks urgent priority, and Pulsing Red (48h+) automatically emails the Hostel Warden with your photo.",
  },
  {
    id: "f3",
    question: "What if staff mark an issue resolved, but the work is incomplete?",
    answer:
      "Tickets only close when you verify them. You can click 'Confirm Resolved' or 'Reject & Reopen' (up to 2 times) to keep the timer running. If you don't respond within 24 hours, the ticket auto-closes.",
  },
  {
    id: "f4",
    question: "Can other students see my complaint and resolution time?",
    answer:
      "Yes. Logged-in residents can view open tickets to upvote duplicates (+1 Same Issue), and anyone can inspect the Resolution History page to see how fast past issues were fixed.",
  },
];
