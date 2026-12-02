// Business details used across the site. Change them here only.
export const site = {
  name: "Luxuryboma",
  tagline: "Real estate media",
  line: "Sell or let the property before the first viewing.",
  description:
    "Buyers and tenants walk through your property on their phone, from Nairobi or abroad. Luxuryboma makes virtual tours, floor plans, staging, film and 3D for homes, godowns and commercial space in Kenya.",
  city: "Nairobi, Kenya",
  // Public address of the site, used in links sent to clients.
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://luxuryboma.vercel.app",
  // WhatsApp number in international format, digits only.
  whatsapp: "254792455289",
  whatsappDisplay: "+254 792 455 289",
  // Leave empty to hide the email line.
  email: "",
};

export function whatsappLink(message: string) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const nav = [
  { href: "/work", label: "Work" },
  { href: "/packages", label: "Packages" },
  { href: "/about", label: "About" },
];
