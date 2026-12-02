// All the words and lists on the site live here, so content can change without touching layout.

export type DeliverableId = "tour" | "dollhouse" | "plan2d" | "plan3d" | "staging" | "model";

export const deliverables: { id: DeliverableId; title: string; text: string }[] = [
  { id: "tour", title: "Virtual tour", text: "A walkable 360° tour that buyers open from a link, on any phone or laptop." },
  { id: "dollhouse", title: "Dollhouse view", text: "The whole property seen from outside, floor by floor, in one glance." },
  { id: "plan2d", title: "2D floor plan", text: "A clean, labelled plan drawn from the capture." },
  { id: "plan3d", title: "3D floor plan", text: "The same plan with depth, so the layout is understood straight away." },
  { id: "staging", title: "Virtual staging", text: "Empty rooms furnished digitally, and always labelled as staged." },
  { id: "model", title: "3D model files", text: "The captured model exported as OBJ or PLY for architects and designers." },
];

export type PackageId = "tour" | "listing" | "launch" | "film";

export const packages: {
  id: PackageId;
  name: string;
  kind: "One-off" | "Monthly";
  summary: string;
  bestFor: string;
  includes: string[];
  isNew?: boolean;
}[] = [
  {
    id: "tour",
    name: "Tour",
    kind: "One-off",
    summary: "The property, walkable online.",
    bestFor: "Agents and landlords with a single property.",
    includes: ["Virtual tour with share link and embed code", "Dollhouse view", "2D floor plan"],
  },
  {
    id: "listing",
    name: "Listing",
    kind: "One-off",
    summary: "Everything you need to advertise a property for sale or rent.",
    bestFor: "Empty units and homes about to be advertised.",
    includes: ["Everything in Tour", "3D floor plan", "Empty rooms furnished digitally (virtual staging)", "Written advert description, ready to post"],
  },
  {
    id: "launch",
    name: "Launch",
    kind: "One-off",
    summary: "The full campaign for a property going to market.",
    bestFor: "Developers and agents launching a property or a new block.",
    includes: ["Everything in Listing", "A property film", "4 short cutdowns for social media"],
  },
  {
    id: "film",
    name: "Film and social",
    kind: "Monthly",
    summary: "Property film and your channels, managed.",
    bestFor: "Developers and agencies marketing month to month.",
    includes: [
      "A property film each month, with short cutdowns",
      "Content planning and posting",
      "Ad campaign management",
      "Enquiry capture from social, ads and tours",
      "Tour hosting",
    ],
    isNew: true,
  },
];

export const addOns: { id: string; name: string; text: string }[] = [
  { id: "model", name: "3D model files", text: "The captured model exported as OBJ or PLY, for architects and designers to work from." },
  { id: "walkable", name: "Walkable 3D home", text: "A free-roam version of the property that visitors move through like a game." },
  { id: "hook", name: "Concept hook shots", text: "Attention-grabbing opening shots for social, built around the real property." },
  { id: "page", name: "Scroll-through property page", text: "A landing page for one flagship property, where scrolling moves through the home." },
  { id: "presenter", name: "Presenter avatar", text: "A consistent on-screen host for your channel's property videos." },
];

export const terms: { title: string; text: string }[] = [
  { title: "Quotes", text: "Every project is quoted after an enquiry, based on the property's type and size." },
  { title: "Payment", text: "One-off work is paid 50% before the shoot and 50% before delivery. Monthly work is invoiced in advance." },
  { title: "Ad spend", text: "You pay advertising platforms directly. We manage the campaigns; you control the spend." },
  { title: "Approvals", text: "You approve every post and every staged or generated scene before it goes live." },
  { title: "Staged content", text: "Staged and generated content is always labelled, and the building itself is never altered." },
  { title: "Plans and models", text: "Floor plans and 3D models are indicative, not survey-grade, unless measured on site." },
  { title: "Hosting", text: "Tours stay live for as long as hosting is active." },
  { title: "On the day", text: "You provide access, power and a clean, cleared property." },
];

export type Sector = "real-estate" | "showroom" | "hospitality";

export const sectors: { id: Sector | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "real-estate", label: "Real estate" },
  { id: "showroom", label: "Showrooms" },
  { id: "hospitality", label: "Hospitality" },
];

export type Project = {
  slug: string;
  title: string;
  client: string;
  place: string;
  sector: Sector;
  tourUrl: string;
  image?: string;
  featured?: boolean;
};

export const projects: Project[] = [
  { slug: "greenville-gardens", title: "Greenville Gardens 3-bed", client: "Residential property", place: "Westlands, Nairobi", sector: "real-estate", tourUrl: "https://realsee.ai/qjMMwkZK", image: "/work/greenville-gardens.webp", featured: true },
  { slug: "onlyou-elgeyo", title: "Onlyou Elgeyo", client: "Residential property", place: "Kilimani, Nairobi", sector: "real-estate", tourUrl: "https://realsee.ai/7kyyNwq8", image: "/work/onlyou-elgeyo.webp", featured: true },
  { slug: "al-husnain-nairobi", title: "Nairobi showroom", client: "Al Husnain Motors", place: "Ngong Road, Nairobi", sector: "showroom", tourUrl: "https://realsee.ai/XN33xYRg", image: "/work/al-husnain.webp", featured: true },
  { slug: "al-husnain-mombasa", title: "Mombasa showroom", client: "Al Husnain Motors", place: "Mombasa", sector: "showroom", tourUrl: "https://realsee.ai/z7RRAeVL", image: "/work/al-husnain.webp" },
  { slug: "al-husnain-kisumu", title: "Kisumu showroom", client: "Al Husnain Motors", place: "Kisumu", sector: "showroom", tourUrl: "https://realsee.ai/jmxxODyM", image: "/work/al-husnain.webp" },
  { slug: "lamborghini-urus", title: "Lamborghini Urus", client: "Al Husnain Motors", place: "Vehicle interior", sector: "showroom", tourUrl: "https://realsee.ai/lq22le5x", image: "/work/al-husnain.webp" },
  { slug: "mercedes-s500", title: "Mercedes S500", client: "Al Husnain Motors", place: "Vehicle interior", sector: "showroom", tourUrl: "https://realsee.ai/VbOOJnVE", image: "/work/al-husnain.webp" },
  { slug: "south-suites", title: "South Suites studio", client: "Short-stay host", place: "Nairobi", sector: "hospitality", tourUrl: "https://realsee.ai/z7RRAaPj" },
];

export const steps: { title: string; text: string }[] = [
  { title: "Capture", text: "We visit the property and capture every room in 360°, with no disruption to occupants or staff." },
  { title: "Build", text: "The capture becomes the tour, the dollhouse, the floor plans, the staged rooms and the model." },
  { title: "Deliver", text: "You receive a share link, embed code and files, on a delivery date agreed for your project." },
];

// Size bands a quote is priced on. Homes are sized by bedrooms, business space by floor area.
export type SizeBand = "studio-1" | "bed-2-3" | "bed-4-5" | "villa" | "com-500" | "com-1500" | "com-large";

export const sizeBands: { id: SizeBand; label: string; short: string; commercial: boolean }[] = [
  { id: "studio-1", label: "Studio or 1 bedroom", short: "studio or 1 bedroom", commercial: false },
  { id: "bed-2-3", label: "2 to 3 bedrooms", short: "2 to 3 bedroom", commercial: false },
  { id: "bed-4-5", label: "4 to 5 bedrooms", short: "4 to 5 bedroom", commercial: false },
  { id: "villa", label: "Villa or larger home", short: "villa", commercial: false },
  { id: "com-500", label: "Up to 500 square metres", short: "up to 500 m²", commercial: true },
  { id: "com-1500", label: "500 to 1,500 square metres", short: "500 to 1,500 m²", commercial: true },
  { id: "com-large", label: "Over 1,500 square metres", short: "over 1,500 m²", commercial: true },
];

export const commercialTypes = ["Commercial", "Showroom", "Hospitality"];

export const propertyTypes =["Apartment", "House", "Commercial", "Showroom", "Hospitality", "Other"] as const;
