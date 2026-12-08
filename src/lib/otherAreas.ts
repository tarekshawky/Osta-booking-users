// Areas OSTA serves that do not have their own page yet. The website lists them by name, and choosing one opens the booking form
// with the area filled in. Taken from Website → Location Manager on 2026-12-07; publishing an area there replaces its entry here.
import { placeBookLink, type PlaceEmirate, type PlaceRow } from "@/lib/places";

type Area = [slug: string, nameEn: string, nameAr: string, coverage?: PlaceRow["coverage"]];

const OTHER: { emirate: PlaceEmirate; areas: Area[] }[] = [
  {
    emirate: { slug: "sharjah", nameEn: "Sharjah", nameAr: "الشارقة", pageSlug: "ac-services-sharjah" },
    areas: [
      ["al-hamriyah", "Al Hamriyah", "الحمرية"],
      ["hamriya-east", "Hamriya East", "الحمرية شرق"],
      ["al-rahmaniya", "Al Rahmaniya", "الرحمانية"],
      ["al-suyoh", "Al Suyoh", "السيوح"],
      ["al-tai", "Al Tai", "الطي"],
      ["hoshi", "Hoshi", "حوشي"],
      ["al-qarayen", "Al Qarayen", "القرائن"],
      ["al-nouf", "Al Nouf", "النوف"],
      ["al-bataeh", "Al Bataeh", "البطائح"],
      ["al-dhaid", "Al Dhaid", "الذيد"],
      ["mleiha", "Mleiha", "مليحة"],
      ["al-madam", "Al Madam", "المدام"],
      ["sharjah-sustainable-city", "Sharjah Sustainable City", "مدينة الشارقة المستدامة"],
    ],
  },
  {
    emirate: { slug: "ajman", nameEn: "Ajman", nameAr: "عجمان", pageSlug: "ac-services-ajman" },
    areas: [
      ["al-zorah", "Al Zorah", "الزوراء"],
      ["al-jarf", "Al Jarf", "الجرف"],
      ["al-muntazai", "Al Muntazai, Ajman", "المنتزي، عجمان"],
    ],
  },
  {
    emirate: { slug: "al-ain", nameEn: "Al Ain", nameAr: "العين", pageSlug: "ac-services-al-ain" },
    areas: [
      ["al-yahar", "Al Yahar", "اليحر"],
      ["al-foah", "Al Foah", "الفوعة"],
      ["zakher", "Zakher", "زاخر"],
      ["al-maqam", "Al Maqam", "المقام"],
      ["al-hili", "Al Hili", "الهيلي"],
      ["al-dhahir", "Al Dhahir", "الظاهر"],
      ["al-towayya", "Al Towayya", "الطوية"],
      ["al-mutarad", "Al Mutarad", "المعترض"],
      ["al-khabisi", "Al Khabisi", "الخبيصي"],
      ["al-khazna", "Al Khazna", "الخزنة"],
      ["sweihan", "Sweihan", "سويحان"],
      ["remah", "Remah", "رماح"],
      ["al-ain-oasis-outskirts", "Al Ain Oasis outskirts", "أطراف واحة العين"],
    ],
  },
  {
    emirate: { slug: "umm-al-quwain", nameEn: "Umm Al Quwain", nameAr: "أم القيوين", pageSlug: null },
    areas: [
      ["al-salamah", "Al Salamah", "السلمة"],
      ["al-ramlah", "Al Ramlah", "الرملة"],
      ["al-raas", "Al Raas", "الرأس"],
      ["al-haditha", "Al Haditha", "الحديثة"],
      ["al-riqqah", "Al Riqqah", "الرقة"],
      ["umm-al-quwain-marina", "Umm Al Quwain Marina", "مرسى أم القيوين", "soon"],
      ["falaj-al-mualla", "Falaj Al Mualla", "فلج المعلا"],
      ["al-dar-al-baida", "Al Dar Al Baida", "الدار البيضاء"],
    ],
  },
];

const nameKey = (emirate: string, name: string) => `${emirate}/${name.trim().toLowerCase()}`;

// The published areas, followed in each emirate by the ones that are only listed. An area that has its page is never listed twice.
export function withOtherAreas(published: PlaceRow[]): PlaceRow[] {
  const live = published.filter((p) => !p.noindex);
  const taken = new Set(live.flatMap((p) => [p.path, nameKey(p.emirate.slug, p.nameEn)]));
  const out = [...live];
  for (const { emirate, areas } of OTHER) {
    const known = live.find((p) => p.emirate.slug === emirate.slug)?.emirate ?? emirate;
    for (const [slug, nameEn, nameAr, coverage = "active"] of areas) {
      if (taken.has(`/locations/${emirate.slug}/${slug}`) || taken.has(nameKey(emirate.slug, nameEn))) continue;
      out.push({ path: placeBookLink({ emirate: known, nameEn }), kind: "area", nameEn, nameAr, coverage, noindex: false, emirate: known, publishedAt: "" });
    }
  }
  return out;
}

export const hasAreaPage = (p: PlaceRow) => p.path.startsWith("/locations/");
