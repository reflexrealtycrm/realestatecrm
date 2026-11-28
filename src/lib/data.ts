// Phase 1 is frontend-only: everything here is static sample data.
// It will be replaced by a real database in a later phase.

export const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Site Visit",
  "Negotiation",
  "Booked",
  "Lost",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SOURCES = [
  "Meta Ads",
  "Google Ads",
  "99acres",
  "MagicBricks",
  "Housing.com",
  "Website",
  "Walk-in",
  "Referral",
  "Channel Partner",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export type Lead = {
  id: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  client: string;
  phone: string;
  project: string;
  property: string;
  source: LeadSource;
  status: LeadStatus;
  /** Budget in rupees */
  budget: number;
  agent: string;
};

export const leads: Lead[] = [
  { id: "PD2A86", date: "2026-12-04", client: "Rohan Mehta", phone: "+91 98201 44321", project: "Green Valley Residency, Thane", property: "2 BHK", source: "99acres", status: "New", budget: 9500000, agent: "Priya Nair" },
  { id: "PD2A85", date: "2026-12-04", client: "Sneha Kulkarni", phone: "+91 99870 11234", project: "Skyline Towers, Pune", property: "3 BHK", source: "Meta Ads", status: "Site Visit", budget: 14200000, agent: "Arjun Rao" },
  { id: "PD2A84", date: "2026-12-04", client: "Vikram Singh", phone: "+91 97690 55123", project: "Palm Grove Villas, Lonavala", property: "Villa", source: "Referral", status: "Booked", budget: 32500000, agent: "Priya Nair" },
  { id: "PD2A83", date: "2026-12-04", client: "Ananya Iyer", phone: "+91 90040 66781", project: "Lakeview Heights, Powai", property: "2 BHK", source: "Google Ads", status: "Negotiation", budget: 18700000, agent: "Karan Shah" },
  { id: "PD2A82", date: "2026-12-04", client: "Aditya Joshi", phone: "+91 98330 77812", project: "Sunrise Plots, Nashik", property: "Plot", source: "Walk-in", status: "Contacted", budget: 4500000, agent: "Arjun Rao" },
  { id: "PD2A81", date: "2026-12-03", client: "Kavya Reddy", phone: "+91 99200 88123", project: "Skyline Towers, Pune", property: "2 BHK", source: "MagicBricks", status: "Booked", budget: 11800000, agent: "Karan Shah" },
  { id: "PD2A80", date: "2026-12-03", client: "Rahul Verma", phone: "+91 98190 99012", project: "Green Valley Residency, Thane", property: "1 BHK", source: "Housing.com", status: "Site Visit", budget: 6200000, agent: "Priya Nair" },
  { id: "PD2A79", date: "2026-12-03", client: "Pooja Desai", phone: "+91 97020 10293", project: "Metro One Offices, BKC", property: "Office", source: "Channel Partner", status: "Negotiation", budget: 45000000, agent: "Neha Gupta" },
  { id: "PD2A78", date: "2026-12-03", client: "Siddharth Patil", phone: "+91 90290 21345", project: "Lakeview Heights, Powai", property: "3 BHK", source: "Website", status: "Lost", budget: 26500000, agent: "Karan Shah" },
  { id: "PD2A77", date: "2026-12-02", client: "Meera Pillai", phone: "+91 98670 32456", project: "Palm Grove Villas, Lonavala", property: "Villa", source: "Meta Ads", status: "Contacted", budget: 29000000, agent: "Neha Gupta" },
  { id: "PD2A76", date: "2026-12-02", client: "Arnav Chopra", phone: "+91 99300 43567", project: "Skyline Towers, Pune", property: "3 BHK", source: "99acres", status: "New", budget: 13500000, agent: "Arjun Rao" },
  { id: "PD2A75", date: "2026-12-02", client: "Ishita Banerjee", phone: "+91 97730 54678", project: "Sunrise Plots, Nashik", property: "Plot", source: "Google Ads", status: "Booked", budget: 3800000, agent: "Priya Nair" },
  { id: "PD2A74", date: "2026-12-01", client: "Nikhil Jain", phone: "+91 98920 65789", project: "Green Valley Residency, Thane", property: "2 BHK", source: "Referral", status: "Site Visit", budget: 9800000, agent: "Neha Gupta" },
  { id: "PD2A73", date: "2026-12-01", client: "Tanvi Shetty", phone: "+91 90820 76890", project: "Metro One Offices, BKC", property: "Office", source: "Channel Partner", status: "Contacted", budget: 38000000, agent: "Karan Shah" },
  { id: "PD2A72", date: "2026-11-30", client: "Harsh Agarwal", phone: "+91 99670 87901", project: "Lakeview Heights, Powai", property: "2 BHK", source: "MagicBricks", status: "New", budget: 17500000, agent: "Arjun Rao" },
  { id: "PD2A71", date: "2026-11-30", client: "Riya Malhotra", phone: "+91 98210 98012", project: "Skyline Towers, Pune", property: "2 BHK", source: "Housing.com", status: "Negotiation", budget: 12100000, agent: "Priya Nair" },
  { id: "PD2A70", date: "2026-11-29", client: "Kunal Bhatt", phone: "+91 97570 09123", project: "Palm Grove Villas, Lonavala", property: "Villa", source: "Walk-in", status: "Lost", budget: 27500000, agent: "Neha Gupta" },
  { id: "PD2A69", date: "2026-11-29", client: "Divya Menon", phone: "+91 90220 11234", project: "Sunrise Plots, Nashik", property: "Plot", source: "Website", status: "Booked", budget: 4200000, agent: "Karan Shah" },
];

export type Stat = {
  label: string;
  value: string;
  change: number;
  icon: "leads" | "visits" | "value" | "bookings";
};

export const stats: Stat[] = [
  { label: "Total Leads", value: "2,480", change: 4.9, icon: "leads" },
  { label: "Site Visits", value: "640", change: 2.7, icon: "visits" },
  { label: "Booking Value", value: "₹18.6 Cr", change: 4.5, icon: "value" },
  { label: "Bookings", value: "86", change: 3.4, icon: "bookings" },
];

/** Booking value per period, in rupees. */
export const monthlyBookings = [
  { label: "Jan", value: 98000000 },
  { label: "Feb", value: 124000000 },
  { label: "Mar", value: 86000000 },
  { label: "Apr", value: 152000000 },
  { label: "May", value: 74000000 },
  { label: "Jun", value: 118000000 },
  { label: "Jul", value: 186000000 },
  { label: "Aug", value: 132000000 },
  { label: "Sep", value: 94000000 },
  { label: "Oct", value: 108000000 },
  { label: "Nov", value: 142000000 },
  { label: "Dec", value: 126000000 },
];

export const yearlyBookings = [
  { label: "2022", value: 820000000 },
  { label: "2023", value: 1040000000 },
  { label: "2024", value: 1180000000 },
  { label: "2025", value: 1360000000 },
  { label: "2026", value: 1540000000 },
];

export const monthlyTarget = { achieved: 177000000, target: 250000000 };
