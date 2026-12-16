export const LEAD_STAGES = [
  "New Lead",
  "Attempted Contact (RNR)",
  "Follow Up / Callback",
  "Qualified",
  "Site Visit Scheduled",
  "Rescheduled",
  "Site Visit Completed",
  "Negotiation",
  "Booked",
  "Lost",
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];

export const LEAD_RECORD_STATUSES = ["Open", "Won", "Lost"] as const;
export type LeadRecordStatus = (typeof LEAD_RECORD_STATUSES)[number];

export const LEAD_SOURCES = [
  "Google Ads",
  "Housing.com",
  "99acres",
  "MagicBricks",
  "Meta Ads",
  "Referral",
  "Channel Partner",
  "Website",
  "Walk-in",
  "Direct",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const BUDGET_RANGES = ["upto 50L", "50L-1CR", "1CR-2CR", "2CR+"] as const;
export type BudgetRange = (typeof BUDGET_RANGES)[number];

export const BUYING_TIMELINES = [
  "Immediately",
  "Within this month",
  "Within next 3 months",
  "3 months+",
] as const;
export type BuyingTimeline = (typeof BUYING_TIMELINES)[number];

export const OWNERS = [
  "Radhika Jain",
  "Neha Pandey",
  "Rohit Sharma",
  "Vivek Gupta",
  "Priya Nair",
  "Akansha Verma",
] as const;

export const PROJECTS = [
  "Nine Reflex",
  "Icon by Merx",
  "Spice Hills Wellness Retreat",
  "Skyline Towers, Pune",
  "Green Valley Residency, Thane",
  "Lakeview Heights, Powai",
  "Palm Grove Villas, Lonavala",
  "Metro One Offices, BKC",
] as const;

export type LeadExtraInfo = {
  id: string;
  label: string;
  value: string;
  addedBy: string;
  addedAt: string;
};

export type NoteCategory =
  | "General"
  | "Stage Move Reason"
  | "Call Summary"
  | "Site Visit"
  | "Extra Info";

export type LeadNote = {
  id: string;
  author: string;
  createdAt: string;
  category: NoteCategory;
  content: string;
  pinned?: boolean;
  stageTransition?: {
    from: LeadStage;
    to: LeadStage;
  };
  extraInfo?: { label: string; value: string }[];
};

export type ActivityKind =
  | "stage_change"
  | "owner_change"
  | "field_change"
  | "note"
  | "call"
  | "whatsapp"
  | "email"
  | "task"
  | "site_visit";

export type LeadActivity = {
  id: string;
  kind: ActivityKind;
  actor: string;
  title: string;
  description?: string;
  fromValue?: string;
  toValue?: string;
  timestamp: string;
};

export type LeadTask = {
  id: string;
  title: string;
  dueDate: string;
  priority: "High" | "Medium" | "Low";
  assignee: string;
  completed: boolean;
};

export type LeadFile = {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
};

export type FollowUpState = "Overdue" | "Today" | "Upcoming" | "None";

export const SITE_VISIT_STATUSES = ["Scheduled", "Completed", "No-show", "Cancelled"] as const;
export type SiteVisitStatus = (typeof SITE_VISIT_STATUSES)[number];

export type SiteVisit = {
  id: string;
  /** yyyy-mm-dd */
  date: string;
  /** HH:mm, 24-hour */
  time: string;
  project: string;
  assignee: string;
  status: SiteVisitStatus;
  notes?: string;
  feedback?: string;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
};

/** Owner choice in the add-lead form that hands the lead to the least busy salesperson. */
export const AUTO_ASSIGN = "Auto-assign (least busy)";

export type Lead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  source: LeadSource;
  stage: LeadStage;
  recordStatus: LeadRecordStatus;
  owner: string;
  createdAt: string;
  updatedAt: string;
  daysInPipeline: number;
  followUpState: FollowUpState;
  followUpLabel: string;
  nextFollowUp: string;
  projectsInterestedIn: string;
  /** Blank for imported leads whose budget is unknown. */
  budgetRange: BudgetRange | "";
  budgetAmount: number;
  buyingTimeline: BuyingTimeline | "";
  authority: string;
  requirementType: string;
  channelPartner: string;
  purpose: "End-use" | "Investment";
  properties: string;
  siteVisitScheduledOn: string;
  extraInfo: LeadExtraInfo[];
  notes: LeadNote[];
  activities: LeadActivity[];
  tasks: LeadTask[];
  files: LeadFile[];
  /** Added later; older leads have no visits stored. */
  siteVisits?: SiteVisit[];
  /** Leadrat import: sub source and status reason (e.g. "Not Answered"). */
  subSource?: string;
  statusReason?: string;
  /** Client Code of the linked contact (Contacts page). */
  contactCode?: string;
  /** Same-name contacts staff can choose from when the match was unsure. */
  possibleContactCodes?: string[];
};

export type StageMeta = {
  topBorder: string;
  headerBg: string;
  dotColor: string;
  pillBg: string;
  pillText: string;
  quickReasons: string[];
};

export const STAGE_META: Record<LeadStage, StageMeta> = {
  "New Lead": {
    topBorder: "border-t-[#8b5cf6]",
    headerBg: "bg-[#f4f1fe]",
    dotColor: "bg-[#8b5cf6]",
    pillBg: "bg-[#f3e8ff]",
    pillText: "text-[#6d28d9]",
    quickReasons: [
      "Re-opened for fresh outreach",
      "Re-assigned from another campaign",
      "Duplicate inquiry merged",
    ],
  },
  "Attempted Contact (RNR)": {
    topBorder: "border-t-[#f97316]",
    headerBg: "bg-[#fff4ed]",
    dotColor: "bg-[#f97316]",
    pillBg: "bg-[#ffedd5]",
    pillText: "text-[#c2410c]",
    quickReasons: [
      "No answer / Ringing (RNR)",
      "Number busy — retry in 2 hours",
      "Phone switched off / Not reachable",
      "Sent WhatsApp intro after missed call",
    ],
  },
  "Follow Up / Callback": {
    topBorder: "border-t-[#eab308]",
    headerBg: "bg-[#fefce8]",
    dotColor: "bg-[#eab308]",
    pillBg: "bg-[#fef9c3]",
    pillText: "text-[#a16207]",
    quickReasons: [
      "Client asked to call back later today",
      "Discussing options with family",
      "Shared brochure & pricing on WhatsApp",
      "Waiting for salary/loan confirmation",
    ],
  },
  Qualified: {
    topBorder: "border-t-[#d97706]",
    headerBg: "bg-[#fef6e7]",
    dotColor: "bg-[#d97706]",
    pillBg: "bg-[#fef3c7]",
    pillText: "text-[#b45309]",
    quickReasons: [
      "Budget and timeline matched project",
      "Shortlisted 2BHK/3BHK configuration",
      "Decision maker confirmed strong interest",
      "Pre-approved home loan ready",
    ],
  },
  "Site Visit Scheduled": {
    topBorder: "border-t-[#22c55e]",
    headerBg: "bg-[#effdf4]",
    dotColor: "bg-[#22c55e]",
    pillBg: "bg-[#dcfce7]",
    pillText: "text-[#15803d]",
    quickReasons: [
      "Weekend family site visit confirmed",
      "Weekday evening tour booked",
      "Pickup & cab arranged for client",
      "Virtual 3D walkthrough + site tour set",
    ],
  },
  Rescheduled: {
    topBorder: "border-t-[#64748b]",
    headerBg: "bg-[#f1f5f9]",
    dotColor: "bg-[#64748b]",
    pillBg: "bg-[#e2e8f0]",
    pillText: "text-[#334155]",
    quickReasons: [
      "Client travelling — moved to next week",
      "Family member unavailable on original date",
      "Weather / traffic delay — new slot set",
    ],
  },
  "Site Visit Completed": {
    topBorder: "border-t-[#06b6d4]",
    headerBg: "bg-[#ecfeff]",
    dotColor: "bg-[#06b6d4]",
    pillBg: "bg-[#cffafe]",
    pillText: "text-[#0e7490]",
    quickReasons: [
      "Liked sample flat & clubhouse amenities",
      "Requested cost sheet for higher floor",
      "Comparing 2 unit options with family",
    ],
  },
  Negotiation: {
    topBorder: "border-t-[#6366f1]",
    headerBg: "bg-[#eef2ff]",
    dotColor: "bg-[#6366f1]",
    pillBg: "bg-[#e0e7ff]",
    pillText: "text-[#4338ca]",
    quickReasons: [
      "Requested floor-rise waiver / payment plan",
      "Negotiating all-inclusive booking price",
      "Token amount & cheque discussion ongoing",
    ],
  },
  Booked: {
    topBorder: "border-t-[#10b981]",
    headerBg: "bg-[#ecfdf5]",
    dotColor: "bg-[#10b981]",
    pillBg: "bg-[#d1fae5]",
    pillText: "text-[#047857]",
    quickReasons: [
      "Token amount received & unit blocked",
      "Booking form signed & KYC submitted",
      "Allotment letter issued",
    ],
  },
  Lost: {
    topBorder: "border-t-[#ef4444]",
    headerBg: "bg-[#fef2f2]",
    dotColor: "bg-[#ef4444]",
    pillBg: "bg-[#fee2e2]",
    pillText: "text-[#b91c1c]",
    quickReasons: [
      "Budget mismatch / Too expensive",
      "Location or possession timeline unsuitable",
      "Purchased property from competitor",
      "Unresponsive after 6+ follow-up attempts",
    ],
  },
};

export const initialLeads: Lead[] = [
  {
    id: "ER-1098",
    name: "Nayantara Saxe",
    phone: "91920628173",
    email: "arhaan53@bora.biz",
    city: "Bengaluru",
    source: "Google Ads",
    stage: "Qualified",
    recordStatus: "Open",
    owner: "Radhika Jain",
    createdAt: "2026-12-01T14:29:00",
    updatedAt: "2026-12-03T11:20:00",
    daysInPipeline: 18,
    followUpState: "Today",
    followUpLabel: "Today",
    nextFollowUp: "2026-12-03",
    projectsInterestedIn: "Spice Hills Wellness Retreat",
    budgetRange: "50L-1CR",
    budgetAmount: 8800000,
    buyingTimeline: "Within this month",
    authority: "Joint",
    requirementType: "3BHK",
    channelPartner: "FuturePlots",
    purpose: "End-use",
    properties: "Tower B · 1104 (Shortlisted)",
    siteVisitScheduledOn: "December 10, 2026, 8:24 PM",
    extraInfo: [
      { id: "ex-1", label: "Preferred Facing", value: "East / Garden View", addedBy: "Radhika Jain", addedAt: "2026-12-02T10:15:00" },
      { id: "ex-2", label: "Home Loan Bank", value: "HDFC Pre-approved (₹70L)", addedBy: "Akansha Verma", addedAt: "2026-12-02T16:40:00" },
      { id: "ex-3", label: "Parking Requirement", value: "2 Covered Slots", addedBy: "Radhika Jain", addedAt: "2026-12-03T09:10:00" },
    ],
    notes: [
      {
        id: "n-101",
        author: "Radhika Jain",
        createdAt: "2026-12-03T10:45:00",
        category: "Call Summary",
        pinned: true,
        content:
          "Spoke with Nayantara & spouse. They want a quiet 3BHK facing the wellness courtyard in Spice Hills and plan to finalize before year-end.",
        extraInfo: [
          { label: "Decision Makers", value: "Nayantara + Husband (Arhaan)" },
          { label: "Floor Preference", value: "8th Floor or above" },
        ],
      },
      {
        id: "n-102",
        author: "Akansha Verma",
        createdAt: "2026-12-01T17:10:00",
        category: "Stage Move Reason",
        content: "Budget (50L–1CR) and timeline verified during discovery call; moved to Qualified.",
        stageTransition: { from: "Follow Up / Callback", to: "Qualified" },
      },
    ],
    activities: [
      {
        id: "a-1",
        kind: "field_change",
        actor: "Akansha Verma",
        title: "Akansha Verma changed 1 record field",
        description: "Updated Site Visit Scheduled On to Dec 10, 2026",
        timestamp: "2026-12-03T14:15:00",
      },
      {
        id: "a-2",
        kind: "note",
        actor: "Radhika Jain",
        title: "Radhika Jain attached a note with extra info",
        description: "Spoke with Nayantara & spouse regarding Spice Hills Tower B courtyard facing.",
        timestamp: "2026-12-03T10:45:00",
      },
      {
        id: "a-3",
        kind: "owner_change",
        actor: "Akansha Verma",
        title: "Akansha Verma changed Owner",
        fromValue: "Rohit Sharma",
        toValue: "Radhika Jain",
        timestamp: "2026-11-26T15:22:00",
      },
      {
        id: "a-4",
        kind: "stage_change",
        actor: "Akansha Verma",
        title: "Akansha Verma changed Stage",
        fromValue: "Follow Up / Callback",
        toValue: "Qualified",
        description: "Budget (50L–1CR) and timeline verified during discovery call.",
        timestamp: "2026-11-18T11:05:00",
      },
    ],
    tasks: [
      {
        id: "t-1",
        title: "Send updated Tower B 3BHK cost sheet & floor plan PDF",
        dueDate: "2026-12-03",
        priority: "High",
        assignee: "Radhika Jain",
        completed: false,
      },
      {
        id: "t-2",
        title: "Confirm cab pickup for Dec 10 site visit",
        dueDate: "2026-12-09",
        priority: "Medium",
        assignee: "Radhika Jain",
        completed: false,
      },
    ],
    files: [
      {
        id: "f-1",
        name: "Spice_Hills_3BHK_FloorPlan.pdf",
        size: "2.4 MB",
        type: "PDF",
        uploadedBy: "Radhika Jain",
        uploadedAt: "2026-12-02",
      },
      {
        id: "f-2",
        name: "TowerB_Payment_Schedule_Dec2026.xlsx",
        size: "480 KB",
        type: "XLSX",
        uploadedBy: "Akansha Verma",
        uploadedAt: "2026-12-03",
      },
    ],
  },
  {
    id: "ER-1097",
    name: "Divij Sankaran 23",
    phone: "9792737223",
    email: "xkaul@hotmail.com",
    city: "Cuttack",
    source: "Website",
    stage: "Qualified",
    recordStatus: "Open",
    owner: "Neha Pandey",
    createdAt: "2026-11-20T14:29:00",
    updatedAt: "2026-12-02T16:10:00",
    daysInPipeline: 157,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 12 days",
    nextFollowUp: "2026-11-21",
    projectsInterestedIn: "Skyline Towers, Pune",
    budgetRange: "50L-1CR",
    budgetAmount: 9200000,
    buyingTimeline: "Immediately",
    authority: "Decision Maker",
    requirementType: "3BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Pending confirmation",
    extraInfo: [
      { id: "ex-21", label: "Relocation Month", value: "January 2027", addedBy: "Neha Pandey", addedAt: "2026-11-22T12:00:00" },
    ],
    notes: [
      {
        id: "n-201",
        author: "Neha Pandey",
        createdAt: "2026-11-21T16:30:00",
        category: "General",
        content: "Relocating to Pune for IT role in Hinjewadi. Needs ready-to-move or near-possession 3BHK.",
      },
    ],
    activities: [
      {
        id: "a-201",
        kind: "call",
        actor: "Neha Pandey",
        title: "Neha Pandey logged an outbound call (4m 18s)",
        description: "Discussed ready-possession inventory in Skyline Towers.",
        timestamp: "2026-11-21T16:25:00",
      },
    ],
    tasks: [
      {
        id: "t-201",
        title: "Follow up on Pune travel dates for site visit",
        dueDate: "2026-11-21",
        priority: "High",
        assignee: "Neha Pandey",
        completed: false,
      },
    ],
    files: [],
  },
  {
    id: "ER-1096",
    name: "Reyansh Din",
    phone: "3828695156",
    email: "ayesha08@gmail.com",
    city: "Malegaon",
    source: "Housing.com",
    stage: "Qualified",
    recordStatus: "Open",
    owner: "Rohit Sharma",
    createdAt: "2026-11-15T14:29:00",
    updatedAt: "2026-12-01T10:00:00",
    daysInPipeline: 231,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 2 months",
    nextFollowUp: "2026-10-05",
    projectsInterestedIn: "Green Valley Residency, Thane",
    budgetRange: "upto 50L",
    budgetAmount: 4800000,
    buyingTimeline: "Within next 3 months",
    authority: "Joint",
    requirementType: "1BHK",
    channelPartner: "Direct",
    purpose: "Investment",
    properties: "Wing A · 402",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [
      {
        id: "n-301",
        author: "Rohit Sharma",
        createdAt: "2026-11-16T11:00:00",
        category: "General",
        content: "Looking for rental yield around Thane West; asked for subvention plan details.",
      },
    ],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1095",
    name: "Manikya Gade",
    phone: "2499139880",
    email: "duadarshit@sani-gill.com",
    city: "Chapra",
    source: "Google Ads",
    stage: "Qualified",
    recordStatus: "Open",
    owner: "Rohit Sharma",
    createdAt: "2026-11-28T14:29:00",
    updatedAt: "2026-12-02T14:29:00",
    daysInPipeline: 22,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 12 days",
    nextFollowUp: "2026-11-21",
    projectsInterestedIn: "Spice Hills Wellness Retreat",
    budgetRange: "upto 50L",
    budgetAmount: 4600000,
    buyingTimeline: "Immediately",
    authority: "Decision Maker",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1094",
    name: "Purab Raja",
    phone: "+917076347798",
    email: "madhup39@mammen-kaur.biz",
    city: "Mumbai",
    source: "Google Ads",
    stage: "Qualified",
    recordStatus: "Open",
    owner: "Rohit Sharma",
    createdAt: "2026-11-29T14:29:00",
    updatedAt: "2026-12-01T14:29:00",
    daysInPipeline: 19,
    followUpState: "Today",
    followUpLabel: "Today",
    nextFollowUp: "2026-12-03",
    projectsInterestedIn: "Lakeview Heights, Powai",
    budgetRange: "1CR-2CR",
    budgetAmount: 16500000,
    buyingTimeline: "Within this month",
    authority: "Decision Maker",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Lakeview · 1502",
    siteVisitScheduledOn: "December 6, 2026, 4:00 PM",
    extraInfo: [
      { id: "ex-41", label: "Current Residence", value: "Chandivali (Rented)", addedBy: "Rohit Sharma", addedAt: "2026-11-30T11:00:00" },
    ],
    notes: [],
    activities: [],
    tasks: [
      {
        id: "t-401",
        title: "Call Purab to confirm Saturday Powai visit",
        dueDate: "2026-12-03",
        priority: "High",
        assignee: "Rohit Sharma",
        completed: false,
      },
    ],
    files: [],
  },
  {
    id: "ER-1093",
    name: "Nayantara Iyengar",
    phone: "6445121315",
    email: "manderaarush@hotmail.com",
    city: "Bidhannagar",
    source: "99acres",
    stage: "New Lead",
    recordStatus: "Open",
    owner: "Vivek Gupta",
    createdAt: "2026-12-02T09:15:00",
    updatedAt: "2026-12-03T08:30:00",
    daysInPipeline: 198,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 10 months",
    nextFollowUp: "2026-02-14",
    projectsInterestedIn: "Green Valley Residency, Thane",
    budgetRange: "50L-1CR",
    budgetAmount: 7800000,
    buyingTimeline: "Within next 3 months",
    authority: "Joint",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1092",
    name: "Alisha Sant",
    phone: "6651243736",
    email: "rbassi@sule-garg.info",
    city: "Vijayanagaram",
    source: "MagicBricks",
    stage: "Attempted Contact (RNR)",
    recordStatus: "Open",
    owner: "Rohit Sharma",
    createdAt: "2026-11-26T14:29:00",
    updatedAt: "2026-12-02T10:15:00",
    daysInPipeline: 129,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 7 months",
    nextFollowUp: "2026-05-01",
    projectsInterestedIn: "Skyline Towers, Pune",
    budgetRange: "upto 50L",
    budgetAmount: 4900000,
    buyingTimeline: "Immediately",
    authority: "Decision Maker",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "Investment",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [
      {
        id: "n-501",
        author: "Rohit Sharma",
        createdAt: "2026-12-02T10:15:00",
        category: "Stage Move Reason",
        content: "Called twice in morning — ringing no response. Sent WhatsApp brochure.",
        stageTransition: { from: "New Lead", to: "Attempted Contact (RNR)" },
      },
    ],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1091",
    name: "Yashvi Sarkar",
    phone: "1637008099",
    email: "ahana-gandhi@seth.com",
    city: "Rewa",
    source: "Meta Ads",
    stage: "Attempted Contact (RNR)",
    recordStatus: "Open",
    owner: "Neha Pandey",
    createdAt: "2026-11-25T11:20:00",
    updatedAt: "2026-12-01T15:40:00",
    daysInPipeline: 161,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 7 months",
    nextFollowUp: "2026-05-10",
    projectsInterestedIn: "Spice Hills Wellness Retreat",
    budgetRange: "50L-1CR",
    budgetAmount: 8100000,
    buyingTimeline: "Within next 3 months",
    authority: "Joint",
    requirementType: "3BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1090",
    name: "Hridaan Lal",
    phone: "1486252071",
    email: "nayantaravenkatesh@hotmail.com",
    city: "Vadodara",
    source: "Google Ads",
    stage: "Attempted Contact (RNR)",
    recordStatus: "Open",
    owner: "Vivek Gupta",
    createdAt: "2026-11-24T16:45:00",
    updatedAt: "2026-11-30T18:00:00",
    daysInPipeline: 161,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 7 months",
    nextFollowUp: "2026-05-12",
    projectsInterestedIn: "Palm Grove Villas, Lonavala",
    budgetRange: "2CR+",
    budgetAmount: 28500000,
    buyingTimeline: "3 months+",
    authority: "Decision Maker",
    requirementType: "Villa",
    channelPartner: "FuturePlots",
    purpose: "Investment",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1089",
    name: "Manjari Kadakia",
    phone: "9705846617",
    email: "hazel68@desai-ganesh.com",
    city: "Satara",
    source: "Referral",
    stage: "Follow Up / Callback",
    recordStatus: "Open",
    owner: "Priya Nair",
    createdAt: "2026-11-22T10:00:00",
    updatedAt: "2026-12-02T17:30:00",
    daysInPipeline: 355,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 7 months",
    nextFollowUp: "2026-05-18",
    projectsInterestedIn: "Skyline Towers, Pune",
    budgetRange: "50L-1CR",
    budgetAmount: 9500000,
    buyingTimeline: "Within this month",
    authority: "Joint",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [
      {
        id: "t-891",
        title: "Callback scheduled for 6:00 PM with Manjari",
        dueDate: "2026-12-03",
        priority: "Medium",
        assignee: "Priya Nair",
        completed: false,
      },
    ],
    files: [],
  },
  {
    id: "ER-1088",
    name: "Anay Bail",
    phone: "6252925298",
    email: "mamootyvenkataraman@bakshi.in",
    city: "Jorhat",
    source: "Website",
    stage: "Follow Up / Callback",
    recordStatus: "Open",
    owner: "Radhika Jain",
    createdAt: "2026-11-21T13:15:00",
    updatedAt: "2026-12-01T12:15:00",
    daysInPipeline: 355,
    followUpState: "Today",
    followUpLabel: "Today",
    nextFollowUp: "2026-12-03",
    projectsInterestedIn: "Green Valley Residency, Thane",
    budgetRange: "50L-1CR",
    budgetAmount: 7200000,
    buyingTimeline: "Within next 3 months",
    authority: "Decision Maker",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1087",
    name: "Zaina Randhawa 234",
    phone: "7878335727",
    email: "hbalasubramanian@yahoo.com",
    city: "Secunderabad",
    source: "Google Ads",
    stage: "Site Visit Scheduled",
    recordStatus: "Open",
    owner: "Vivek Gupta",
    createdAt: "2026-11-20T14:29:00",
    updatedAt: "2026-12-03T09:00:00",
    daysInPipeline: 355,
    followUpState: "Today",
    followUpLabel: "Today",
    nextFollowUp: "2026-12-03",
    projectsInterestedIn: "Palm Grove Villas, Lonavala",
    budgetRange: "2CR+",
    budgetAmount: 31000000,
    buyingTimeline: "Within this month",
    authority: "Joint",
    requirementType: "Villa",
    channelPartner: "FuturePlots",
    purpose: "End-use",
    properties: "Villa 14 (Corner)",
    siteVisitScheduledOn: "December 5, 2026, 11:00 AM",
    extraInfo: [
      { id: "ex-871", label: "Visit Guests", value: "4 family members", addedBy: "Vivek Gupta", addedAt: "2026-12-02T14:00:00" },
    ],
    notes: [
      {
        id: "n-871",
        author: "Vivek Gupta",
        createdAt: "2026-12-02T14:00:00",
        category: "Site Visit",
        content: "Confirmed corner villa visit for Saturday 11 AM. Requested clubhouse walkthrough.",
      },
    ],
    activities: [],
    tasks: [
      {
        id: "t-871",
        title: "Assign site relationship manager for Villa 14 tour",
        dueDate: "2026-12-04",
        priority: "High",
        assignee: "Vivek Gupta",
        completed: false,
      },
    ],
    files: [],
  },
  {
    id: "ER-1086",
    name: "Pranay Sachdeva",
    phone: "4302623587",
    email: "talwarsamar@yahoo.com",
    city: "Indore",
    source: "Channel Partner",
    stage: "Site Visit Scheduled",
    recordStatus: "Open",
    owner: "Neha Pandey",
    createdAt: "2026-11-18T09:30:00",
    updatedAt: "2026-12-02T12:15:00",
    daysInPipeline: 350,
    followUpState: "Upcoming",
    followUpLabel: "In 2 days",
    nextFollowUp: "2026-12-05",
    projectsInterestedIn: "Metro One Offices, BKC",
    budgetRange: "2CR+",
    budgetAmount: 42000000,
    buyingTimeline: "Immediately",
    authority: "Decision Maker",
    requirementType: "Office",
    channelPartner: "Apex Realty CP",
    purpose: "Investment",
    properties: "Floor 9 · Suite 902",
    siteVisitScheduledOn: "December 5, 2026, 3:30 PM",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1085",
    name: "Kiaan Kohli 435",
    phone: "4118663151",
    email: "vardaniya43@yahoo.com",
    city: "Jodhpur",
    source: "99acres",
    stage: "Rescheduled",
    recordStatus: "Open",
    owner: "Priya Nair",
    createdAt: "2026-11-17T10:30:00",
    updatedAt: "2026-12-01T17:45:00",
    daysInPipeline: 255,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 10 months",
    nextFollowUp: "2026-02-20",
    projectsInterestedIn: "Lakeview Heights, Powai",
    budgetRange: "1CR-2CR",
    budgetAmount: 18200000,
    buyingTimeline: "Within next 3 months",
    authority: "Joint",
    requirementType: "3BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "December 12, 2026, 11:30 AM",
    extraInfo: [],
    notes: [
      {
        id: "n-851",
        author: "Priya Nair",
        createdAt: "2026-12-01T17:45:00",
        category: "Stage Move Reason",
        content: "Client had flight delay from Jodhpur; rescheduled site visit to Dec 12.",
        stageTransition: { from: "Site Visit Scheduled", to: "Rescheduled" },
      },
    ],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1084",
    name: "Diya Dar",
    phone: "6046500806",
    email: "ggoswami@gmail.com",
    city: "Surendranagar Dudhrej",
    source: "Meta Ads",
    stage: "Rescheduled",
    recordStatus: "Open",
    owner: "Radhika Jain",
    createdAt: "2026-11-16T11:20:00",
    updatedAt: "2026-11-30T16:10:00",
    daysInPipeline: 355,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 7 months",
    nextFollowUp: "2026-05-08",
    projectsInterestedIn: "Spice Hills Wellness Retreat",
    budgetRange: "50L-1CR",
    budgetAmount: 8400000,
    buyingTimeline: "3 months+",
    authority: "Joint",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "December 14, 2026, 2:00 PM",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1083",
    name: "Shlok Lal",
    phone: "+912678391227",
    email: "vedika53@yahoo.co",
    city: "Pune",
    source: "Channel Partner",
    stage: "Site Visit Completed",
    recordStatus: "Open",
    owner: "Rohit Sharma",
    createdAt: "2026-11-14T14:29:00",
    updatedAt: "2026-12-03T10:15:00",
    daysInPipeline: 19,
    followUpState: "Today",
    followUpLabel: "Today",
    nextFollowUp: "2026-12-03",
    projectsInterestedIn: "Skyline Towers, Pune",
    budgetRange: "upto 50L",
    budgetAmount: 4950000,
    buyingTimeline: "Within this month",
    authority: "Decision Maker",
    requirementType: "1BHK",
    channelPartner: "Horizon Brokers",
    purpose: "End-use",
    properties: "Wing C · 705",
    siteVisitScheduledOn: "Visited Dec 1, 2026",
    extraInfo: [
      { id: "ex-831", label: "Feedback", value: "Loved balcony view, wants 1% CP discount", addedBy: "Rohit Sharma", addedAt: "2026-12-01T18:00:00" },
    ],
    notes: [],
    activities: [],
    tasks: [
      {
        id: "t-831",
        title: "Share revised final quote with CP Horizon Brokers",
        dueDate: "2026-12-03",
        priority: "High",
        assignee: "Rohit Sharma",
        completed: false,
      },
    ],
    files: [],
  },
  {
    id: "ER-1082",
    name: "Shamik Vaidya",
    phone: "8896187858",
    email: "ukapur@yahoo.com",
    city: "Thane",
    source: "Referral",
    stage: "Negotiation",
    recordStatus: "Open",
    owner: "Radhika Jain",
    createdAt: "2026-11-12T14:29:00",
    updatedAt: "2026-12-03T11:50:00",
    daysInPipeline: 21,
    followUpState: "Today",
    followUpLabel: "Today",
    nextFollowUp: "2026-12-03",
    projectsInterestedIn: "Green Valley Residency, Thane",
    budgetRange: "50L-1CR",
    budgetAmount: 9600000,
    buyingTimeline: "Immediately",
    authority: "Decision Maker",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Tower A · 1201",
    siteVisitScheduledOn: "Visited Nov 28, 2026",
    extraInfo: [
      { id: "ex-821", label: "Negotiation Ask", value: "Waive ₹1.5L floor-rise + modular kitchen", addedBy: "Radhika Jain", addedAt: "2026-12-02T19:00:00" },
    ],
    notes: [
      {
        id: "n-821",
        author: "Radhika Jain",
        createdAt: "2026-12-02T19:05:00",
        category: "Stage Move Reason",
        content: "Client ready to issue ₹2L token cheque if floor-rise waiver is approved by sales head.",
        stageTransition: { from: "Site Visit Completed", to: "Negotiation" },
        extraInfo: [{ label: "Token Readiness", value: "₹2,00,000 Cheque Ready" }],
      },
    ],
    activities: [],
    tasks: [
      {
        id: "t-821",
        title: "Get VP approval on floor-rise waiver for Tower A 1201",
        dueDate: "2026-12-03",
        priority: "High",
        assignee: "Radhika Jain",
        completed: false,
      },
    ],
    files: [],
  },
  {
    id: "ER-1081",
    name: "Onkar Raja",
    phone: "1531878090",
    email: "qlal@yahoo.co",
    city: "Mumbai",
    source: "Referral",
    stage: "Booked",
    recordStatus: "Won",
    owner: "Neha Pandey",
    createdAt: "2026-11-05T14:29:00",
    updatedAt: "2026-12-01T16:40:00",
    daysInPipeline: 26,
    followUpState: "None",
    followUpLabel: "Completed",
    nextFollowUp: "",
    projectsInterestedIn: "Lakeview Heights, Powai",
    budgetRange: "1CR-2CR",
    budgetAmount: 18500000,
    buyingTimeline: "Immediately",
    authority: "Decision Maker",
    requirementType: "3BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Lakeview · 1803 (Booked)",
    siteVisitScheduledOn: "Visited Nov 18, 2026",
    extraInfo: [
      { id: "ex-811", label: "Booking Token", value: "₹5,00,000 (HDFC Cheque #441920)", addedBy: "Neha Pandey", addedAt: "2026-12-01T16:40:00" },
    ],
    notes: [
      {
        id: "n-811",
        author: "Neha Pandey",
        createdAt: "2026-12-01T16:40:00",
        category: "Stage Move Reason",
        content: "Token received and allotment form signed for Unit 1803.",
        stageTransition: { from: "Negotiation", to: "Booked" },
      },
    ],
    activities: [],
    tasks: [],
    files: [
      {
        id: "f-811",
        name: "Allotment_Form_OnkarRaja_1803.pdf",
        size: "1.1 MB",
        type: "PDF",
        uploadedBy: "Neha Pandey",
        uploadedAt: "2026-12-01",
      },
    ],
  },
  {
    id: "ER-1080",
    name: "Riya Khare",
    phone: "6252274659",
    email: "karpeshaiv@gmail.com",
    city: "Pune",
    source: "Walk-in",
    stage: "Lost",
    recordStatus: "Lost",
    owner: "Vivek Gupta",
    createdAt: "2026-11-02T14:29:00",
    updatedAt: "2026-11-28T12:00:00",
    daysInPipeline: 26,
    followUpState: "None",
    followUpLabel: "Lost",
    nextFollowUp: "",
    projectsInterestedIn: "Skyline Towers, Pune",
    budgetRange: "50L-1CR",
    budgetAmount: 8500000,
    buyingTimeline: "Within next 3 months",
    authority: "Joint",
    requirementType: "3BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Visited Nov 14, 2026",
    extraInfo: [
      { id: "ex-801", label: "Loss Reason", value: "Preferred 2027 possession; chose nearby project", addedBy: "Vivek Gupta", addedAt: "2026-11-28T12:00:00" },
    ],
    notes: [
      {
        id: "n-801",
        author: "Vivek Gupta",
        createdAt: "2026-11-28T12:00:00",
        category: "Stage Move Reason",
        content: "Purchased resale unit in Baner due to immediate school admission.",
        stageTransition: { from: "Negotiation", to: "Lost" },
      },
    ],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1079",
    name: "Ishaan Jaggi",
    phone: "4104127776",
    email: "bshukla@gmail.com",
    city: "Nagpur",
    source: "Google Ads",
    stage: "Follow Up / Callback",
    recordStatus: "Open",
    owner: "Neha Pandey",
    createdAt: "2026-11-27T14:29:00",
    updatedAt: "2026-12-02T11:30:00",
    daysInPipeline: 6,
    followUpState: "Upcoming",
    followUpLabel: "Tomorrow",
    nextFollowUp: "2026-12-04",
    projectsInterestedIn: "Spice Hills Wellness Retreat",
    budgetRange: "50L-1CR",
    budgetAmount: 7900000,
    buyingTimeline: "3 months+",
    authority: "Decision Maker",
    requirementType: "2BHK",
    channelPartner: "Direct",
    purpose: "Investment",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
  {
    id: "ER-1078",
    name: "Mohanlal Bandi 234",
    phone: "8323253955",
    email: "riyaarya@manda-dua.org",
    city: "Jaipur",
    source: "Housing.com",
    stage: "Qualified",
    recordStatus: "Open",
    owner: "Rohit Sharma",
    createdAt: "2026-11-25T14:29:00",
    updatedAt: "2026-12-02T09:40:00",
    daysInPipeline: 8,
    followUpState: "Overdue",
    followUpLabel: "Overdue - 3 days",
    nextFollowUp: "2026-11-30",
    projectsInterestedIn: "Green Valley Residency, Thane",
    budgetRange: "upto 50L",
    budgetAmount: 4700000,
    buyingTimeline: "Within this month",
    authority: "Joint",
    requirementType: "1BHK",
    channelPartner: "Direct",
    purpose: "End-use",
    properties: "Empty",
    siteVisitScheduledOn: "Not scheduled",
    extraInfo: [],
    notes: [],
    activities: [],
    tasks: [],
    files: [],
  },
];

export type IntegrationItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  badgeColor: string;
  shortCode: string;
  installed: boolean;
};

export const initialIntegrations: IntegrationItem[] = [
  {
    id: "99acres",
    name: "99acres",
    category: "Real Estate Portal",
    description: "Tap into a massive home-buyer audience and fill your pipeline with verified leads.",
    badgeColor: "bg-sky-600 text-white",
    shortCode: "99",
    installed: true,
  },
  {
    id: "aisensy",
    name: "AiSensy",
    category: "WhatsApp Automation",
    description: "Nurture and convert leads faster through automated, personalized WhatsApp conversations.",
    badgeColor: "bg-emerald-600 text-white",
    shortCode: "Ai",
    installed: true,
  },
  {
    id: "allevents",
    name: "AllEvents",
    category: "Event Management",
    description: "Capture event leads, sync attendee data, and manage property expo follow-ups effortlessly.",
    badgeColor: "bg-teal-600 text-white",
    shortCode: "AE",
    installed: false,
  },
  {
    id: "ameyo",
    name: "Ameyo",
    category: "Cloud Contact Center",
    description: "Scale conversations with intelligent routing, automation, and reporting built for sales teams.",
    badgeColor: "bg-blue-700 text-white",
    shortCode: "Am",
    installed: false,
  },
  {
    id: "calendly",
    name: "Calendly",
    category: "Scheduling Tool",
    description: "Turn interest into site visit meetings effortlessly with one-click booking for demos and calls.",
    badgeColor: "bg-indigo-600 text-white",
    shortCode: "Ca",
    installed: true,
  },
  {
    id: "cans-cloud",
    name: "CANS Cloud",
    category: "Cloud Telephony",
    description: "Place click-to-call from PropDesk and sync CANS call logs, status, and recordings onto the right lead.",
    badgeColor: "bg-zinc-900 text-white",
    shortCode: "CC",
    installed: false,
  },
  {
    id: "cloudconnect",
    name: "CloudConnect",
    category: "Cloud Telephony",
    description: "Connect inbound and outbound calling with real-time CRM popups, click-to-call, and call tracking.",
    badgeColor: "bg-amber-600 text-white",
    shortCode: "CL",
    installed: false,
  },
  {
    id: "commonfloor",
    name: "CommonFloor",
    category: "Real Estate Portal",
    description: "Connect with serious home buyers searching verified property listings and capture qualified leads.",
    badgeColor: "bg-orange-600 text-white",
    shortCode: "CF",
    installed: false,
  },
  {
    id: "contact-form-7",
    name: "Contact Form 7",
    category: "Website Forms",
    description: "Capture leads from WordPress website forms and sync project enquiries directly into your pipeline.",
    badgeColor: "bg-cyan-700 text-white",
    shortCode: "W7",
    installed: false,
  },
  {
    id: "deepcall",
    name: "DeepCall",
    category: "Cloud Telephony",
    description: "Click-to-call and call tracking with DeepCall cloud telephony and automated call logs.",
    badgeColor: "bg-rose-600 text-white",
    shortCode: "DC",
    installed: false,
  },
  {
    id: "doubletick",
    name: "DoubleTick",
    category: "WhatsApp Engagement",
    description: "Send and receive WhatsApp messages via DoubleTick. Sync templates and track buyer conversations.",
    badgeColor: "bg-green-700 text-white",
    shortCode: "DT",
    installed: false,
  },
  {
    id: "mcube",
    name: "Engage (MCUBE)",
    category: "Cloud Telephony & WhatsApp",
    description: "Turn calls and WhatsApp into a structured sales channel with automatic lead attribution.",
    badgeColor: "bg-slate-900 text-white",
    shortCode: "MC",
    installed: false,
  },
  {
    id: "magicbricks",
    name: "MagicBricks",
    category: "Real Estate Portal",
    description: "Sync high-intent property portal inquiries in real time with instant round-robin lead routing.",
    badgeColor: "bg-red-600 text-white",
    shortCode: "MB",
    installed: true,
  },
  {
    id: "housing",
    name: "Housing.com",
    category: "Real Estate Portal",
    description: "Import verified buyer and tenant inquiries automatically from Housing.com project listings.",
    badgeColor: "bg-violet-700 text-white",
    shortCode: "H",
    installed: true,
  },
  {
    id: "meta-ads",
    name: "Meta Lead Ads",
    category: "Paid Social",
    description: "Ingest Facebook and Instagram property ad forms in under 10 seconds into Today's Work Leads.",
    badgeColor: "bg-blue-600 text-white",
    shortCode: "Fb",
    installed: true,
  },
  {
    id: "google-ads",
    name: "Google Ads",
    category: "Search & Display",
    description: "Capture search campaign form leads with full UTM, keyword, and project attribution.",
    badgeColor: "bg-emerald-700 text-white",
    shortCode: "G",
    installed: true,
  },
];

// Kept for overview cards compatibility
export const scoreCards = {
  leadHealth: { value: 82, note: "On track" },
  daysToClose: { value: 25, note: "2.5 days faster than last month" },
};

export const loanApproval = {
  client: "Nayantara Saxe",
  bank: "HDFC home loan",
  project: "Spice Hills Wellness Retreat",
  minDays: 7,
  maxDays: 10,
  progress: 0.65,
};

export const documents = { count: 4, latest: ["Allotment Form", "Floor Plan", "Cost Sheet"] };

export type PropertyTone = "green" | "blue" | "orange";
export type TopProperty = {
  title: string;
  location: string;
  price: number;
  tag: string;
  highlight: boolean;
  tone: PropertyTone;
};

export const topProperties: TopProperty[] = [
  { title: "3 BHK · Spice Hills Retreat", location: "Bengaluru", price: 8800000, tag: "Hot", highlight: true, tone: "green" },
  { title: "2 BHK · Lakeview Heights", location: "Powai", price: 18500000, tag: "Best seller", highlight: true, tone: "blue" },
  { title: "Villa · Palm Grove", location: "Lonavala", price: 31000000, tag: "New launch", highlight: false, tone: "orange" },
];
