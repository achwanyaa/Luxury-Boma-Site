import { readFileSync } from "node:fs";
import path from "node:path";
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { packages } from "@/lib/content";
import { site } from "@/lib/site";
import type { Quote } from "./quotes";

// The quote as a one-page PDF in the site's colours, built from the saved quote.

// Listed for deployment in next.config.ts (outputFileTracingIncludes), so the bundler need not follow them.
const asset = (...p: string[]) => path.join(/*turbopackIgnore: true*/ process.cwd(), ...p);
// Fonts are handed over as data, which works the same on every operating system.
const font = (...p: string[]) => `data:font/woff;base64,${readFileSync(asset("node_modules", "@fontsource", ...p)).toString("base64")}`;
const jost = (w: number) => font("jost", "files", `jost-latin-${w}-normal.woff`);
const cormorant = (w: number) => font("cormorant-garamond", "files", `cormorant-garamond-latin-${w}-normal.woff`);

let fontsReady = false;
function fonts() {
  if (fontsReady) return;
  Font.register({ family: "Jost", fonts: [{ src: jost(300), fontWeight: 300 }, { src: jost(400), fontWeight: 400 }, { src: jost(500), fontWeight: 500 }] });
  Font.register({ family: "Cormorant", fonts: [{ src: cormorant(500), fontWeight: 500 }] });
  Font.registerHyphenationCallback((word) => [word]);
  fontsReady = true;
}

const ink = "#14171a";
const panel = "#1b2024";
const gold = "#dcb65e";
const cream = "#f4efe4";
const mute = "#a9a69c";
const line = "#4a4230";

const s = StyleSheet.create({
  page: { backgroundColor: ink, color: cream, fontFamily: "Jost", fontWeight: 300, fontSize: 10.5, lineHeight: 1.5, paddingTop: 44, paddingHorizontal: 48, paddingBottom: 36 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: 22, borderBottomWidth: 1, borderBottomColor: line },
  logo: { height: 84, width: 105, objectFit: "contain" },
  right: { alignItems: "flex-end" },
  eyebrow: { fontSize: 8, letterSpacing: 1.8, textTransform: "uppercase", color: gold, fontWeight: 500 },
  number: { fontFamily: "Cormorant", fontWeight: 500, fontSize: 34, lineHeight: 1.1, marginTop: 4 },
  muted: { color: mute },
  strong: { color: cream, fontWeight: 400 },
  cols: { flexDirection: "row", marginTop: 22 },
  col: { flex: 1 },
  big: { fontFamily: "Cormorant", fontWeight: 500, fontSize: 17, lineHeight: 1.25, marginTop: 5 },
  thead: { flexDirection: "row", justifyContent: "space-between", marginTop: 24, paddingBottom: 7, borderBottomWidth: 1, borderBottomColor: line },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#2c2a22" },
  pkg: { fontFamily: "Cormorant", fontWeight: 500, fontSize: 16, lineHeight: 1.2 },
  amount: { fontSize: 12, fontWeight: 400 },
  totals: { marginTop: 14, marginLeft: "auto", width: 232 },
  total: { flexDirection: "row", justifyContent: "space-between", backgroundColor: gold, color: ink, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 11, fontSize: 12.5, fontWeight: 500, marginBottom: 4 },
  split: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, color: mute },
  option: { marginTop: 20, padding: 16, backgroundColor: panel, borderWidth: 1, borderColor: "#2c2a22", borderRadius: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  optionName: { fontFamily: "Cormorant", fontWeight: 500, fontSize: 15, marginTop: 3 },
  optionPrice: { fontSize: 13, fontWeight: 400, color: gold, textAlign: "right" },
  terms: { marginTop: 20, flexDirection: "row", flexWrap: "wrap" },
  term: { width: "50%", paddingRight: 18, marginTop: 7, fontSize: 9.5, color: mute },
  foot: { position: "absolute", left: 48, right: 48, bottom: 30, paddingTop: 12, borderTopWidth: 1, borderTopColor: line, flexDirection: "row", justifyContent: "space-between", fontSize: 9.5, color: mute },
});

const kes = (n: number) => n.toLocaleString("en-KE");
const nice = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const pkg = (id: string) => packages.find((p) => p.id === id);

const includes: Record<string, string[]> = {
  tour: ["Walkable virtual tour, with a share link and embed code", "Dollhouse view of the whole property", "2D floor plan", "Tour hosting for the first 12 months"],
  listing: ["Walkable virtual tour, dollhouse view and 2D floor plan", "3D floor plan", "3 empty rooms furnished digitally", "Written advert description, ready to post", "Tour hosting for the first 12 months"],
  launch: ["Everything in Listing: tour, floor plans, staged rooms, advert description", "A property film", "4 short cutdowns for social media", "Tour hosting for the first 12 months"],
};
const upsellText: Record<string, string> = {
  listing: "Everything in Tour, plus a 3D floor plan, 3 empty rooms furnished digitally, and a written advert description ready to post.",
  launch: "Everything in Listing, plus a property film and 4 short cutdowns for social media.",
};

function Term({ title, text }: { title: string; text: string }) {
  return (
    <Text style={s.term}>
      <Text style={s.strong}>{title} </Text>
      {text}
    </Text>
  );
}

export async function renderQuotePdf(quote: Quote) {
  fonts();
  const snap = quote.snapshot;
  const half = Math.round(quote.amount / 2);
  const doc = (
    <Document title={`Luxuryboma quote ${quote.number}`} author="Luxuryboma">
      <Page size="A4" style={s.page}>
        <View style={s.top}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={{ data: readFileSync(asset("public", "brand", "logo-full.png")), format: "png" }} style={s.logo} />
          <View style={s.right}>
            <Text style={s.eyebrow}>Quote</Text>
            <Text style={s.number}>{quote.number}</Text>
            <Text style={s.muted}>
              Date <Text style={s.strong}>{nice(snap.date)}</Text>
            </Text>
            <Text style={s.muted}>
              Valid until <Text style={s.strong}>{nice(quote.valid_until)}</Text>
            </Text>
          </View>
        </View>

        <View style={s.cols}>
          <View style={s.col}>
            <Text style={s.eyebrow}>Prepared for</Text>
            <Text style={s.big}>{snap.name || "Client"}</Text>
            {snap.company ? <Text style={s.muted}>{snap.company}</Text> : null}
          </View>
          <View style={s.col}>
            <Text style={s.eyebrow}>Property</Text>
            <Text style={s.big}>{snap.location || "Nairobi"}</Text>
            <Text style={s.muted}>
              {snap.property.charAt(0).toUpperCase() + snap.property.slice(1)}
              {snap.vacant ? ", vacant" : ""}
            </Text>
            {snap.shootDate ? (
              <Text style={s.muted}>
                Preferred shoot date <Text style={s.strong}>{nice(snap.shootDate)}</Text>
              </Text>
            ) : null}
          </View>
        </View>

        <View style={s.thead}>
          <Text style={s.eyebrow}>Package</Text>
          <Text style={s.eyebrow}>Amount (KES)</Text>
        </View>
        <View style={s.row}>
          <View style={{ flex: 1, paddingRight: 20 }}>
            <Text style={s.pkg}>{pkg(quote.package)?.name ?? quote.package}</Text>
            {(includes[quote.package] ?? []).map((l) => (
              <Text key={l} style={[s.muted, { marginTop: 2 }]}>
                <Text style={{ color: gold }}>·  </Text>
                {l}
              </Text>
            ))}
          </View>
          <Text style={s.amount}>{kes(quote.amount)}</Text>
        </View>

        <View style={s.totals}>
          <View style={s.total}>
            <Text>Total</Text>
            <Text>KES {kes(quote.amount)}</Text>
          </View>
          <View style={s.split}>
            <Text>Deposit to confirm the shoot (50%)</Text>
            <Text>{kes(half)}</Text>
          </View>
          <View style={s.split}>
            <Text>Balance before delivery (50%)</Text>
            <Text>{kes(quote.amount - half)}</Text>
          </View>
        </View>

        {quote.upsell_package ? (
          <View style={s.option}>
            <View style={{ flex: 1, paddingRight: 20 }}>
              <Text style={s.eyebrow}>{snap.vacant ? "Recommended for a vacant unit" : "Also worth considering"}</Text>
              <Text style={s.optionName}>Upgrade to {pkg(quote.upsell_package)?.name}</Text>
              <Text style={[s.muted, { marginTop: 3 }]}>{upsellText[quote.upsell_package]}</Text>
            </View>
            <View>
              <Text style={s.optionPrice}>KES {kes(quote.upsell_amount)}</Text>
              <Text style={[s.muted, { fontSize: 9, textAlign: "right" }]}>in place of {kes(quote.amount)}</Text>
            </View>
          </View>
        ) : null}

        <View style={{ marginTop: 20 }}>
          <Text style={s.eyebrow}>Terms</Text>
          <View style={[s.terms, { marginTop: 0 }]}>
            <Term title="Payment." text="50% deposit before the shoot, 50% before delivery." />
            <Term title="Changes." text="Two rounds of changes are included." />
            <Term title="Hosting." text={snap.hostingRenewal ? `Included for 12 months, then KES ${kes(snap.hostingRenewal)} per tour per year.` : "Included for the first 12 months."} />
            <Term title="On the day." text="You provide access, power and a clean, cleared property." />
            <Term title="Floor plans." text="Indicative, not survey-grade." />
            <Term title="Staged rooms." text="Always labelled as staged." />
          </View>
        </View>

        <View style={s.foot}>
          <Text>Luxuryboma · Real estate media, Nairobi</Text>
          <Text>
            WhatsApp <Text style={{ color: gold }}>{site.whatsappDisplay}</Text> · {site.url.replace(/^https?:\/\//, "")}
          </Text>
        </View>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
