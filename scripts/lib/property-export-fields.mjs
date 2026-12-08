// Maps a row of the old CRM's "All Residential" export to propdesk.properties columns.
// Shared by fill-properties.mjs (fill empty fields) and add-properties.mjs (insert new rows).
export const text = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v, max = 2e9) => {
  const n = Number(text(v));
  return Number.isFinite(n) && n > 0 && n < max ? Math.round(n) : null;
};
const bigint = (v) => int(v, 1e11);
const bhk = (v) => {
  const n = Number(text(v));
  return Number.isFinite(n) && n > 0 && n < 100 ? n : null;
};

// column → [value from the export row, "text" | "number"]
export function fields(r) {
  const forValue = text(r["Property For"]);
  return {
    property_for: [forValue === "Lease" ? "Rent" : forValue === "Outright" ? "Sale" : null, "number"],
    title: [text(r["Property Name"], 160), "text"],
    project: [text(r["Project Name"], 160), "text"],
    unit_number: [text(r["Unit No"], 40), "text"],
    floor_number: [text(r["Floor"], 20), "text"],
    bhk: [bhk(r["Total Bedrooms"]), "number"],
    area_sqft: [int(r["Saleable / Built Up Area"], 1e7), "number"],
    carpet_area_sqft: [int(r["Carpet Area"], 1e7), "number"],
    expected_rent: [bigint(r["Expected Rent"]), "number"],
    owner_id: [text(r["Owner ID"]), "text"],
    area_name: [text(r["Area"]), "text"],
    assigned_to: [text(r["Assigned To"]), "text"],
    furnishing: [text(r["Furnishings"]), "text"],
    bathrooms: [int(r["Total Bathrooms"], 100), "number"],
    street: [text(r["Street"]), "text"],
    landmark: [text(r["Landmark"]), "text"],
    building: [text(r["Building/Plot"]), "text"],
    locality: [text(r["Locality / Street"]), "text"],
    city: [text(r["City"]), "text"],
    state: [text(r["State"]), "text"],
    country: [text(r["Country"]), "text"],
    parking: [text(r["Parking"]), "text"],
    car_parkings: [int(r["No Of Car Parkings"], 100), "number"],
    internal_comments: [text(r["Internal Comments (private comments)"], 4000), "text"],
    description: [text(r["External Comments (public comments that will be shown on the website)"], 2000), "text"],
    plot_area_unit: [text(r["Plot Unit Of Area"]), "text"],
    owner_mobile: [text(r["Owner Mobile"], 40), "text"],
    owner_email: [text(r["Owner Email ID"]), "text"],
    source_channel: [text(r["Source Channel"]), "text"],
    broker_mobile: [text(r["Broker Mobile"], 40), "text"],
    broker_first_name: [text(r["Broker First Name"]), "text"],
    wing: [text(r["Wing"], 40), "text"],
    terrace_area: [int(r["Terrace Area"], 1e7), "number"],
    total_floors: [int(r["No Of Floors"], 1000), "number"],
    created_by: [text(r["Created By"]), "text"],
    updated_by: [text(r["Last Updated By"]), "text"],
  };
}
