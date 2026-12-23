// The words and choices of each maintenance contract page. The page's title, address and admin SEO fields still come from the CMS; this file adds
// what differs per contract: what it covers, its questions, its description and which services the calculator starts with.
// The Arabic is a working translation and should be reviewed by OSTA.
import type { MaintenancePackage } from "./api";

export type Lang = "en" | "ar";
type Text = { en: string; ar: string };
type Faq = { q: Text; a: Text };
type Packages = Pick<MaintenancePackage, "nameEn" | "nameAr" | "price" | "maxAcUnits">[];

export type Contract = {
  name: Text;
  topic: Text;
  // Service codes of the AMC price list that are ticked when the calculator opens.
  services: string[];
  home?: boolean;
  // The AMC price list has nothing for this contract, so the page asks for a quotation instead.
  noCalculator?: boolean;
  includes: { en: string[]; ar: string[] };
  faq: (packages: Packages) => Faq[];
};

const q = (en: string, ar: string, answerEn: string, answerAr: string): Faq => ({ q: { en, ar }, a: { en: answerEn, ar: answerAr } });
const fixed = (...items: Faq[]) => () => items;

const sized = (packages: Packages) => packages.filter((p) => p.price !== null && p.maxAcUnits).sort((a, b) => a.maxAcUnits! - b.maxAcUnits!);
const aed = (n: number) => n.toLocaleString("en-US");
const firstWord = (name: string) => name.replace(/\s*Package$/i, "");

const AC = "SPLIT_AC";
const HOME_SERVICES = [AC, "PLUMBING", "ELECTRICAL", "HANDYMAN"];
const CORE = [AC, "PLUMBING", "ELECTRICAL"];

export const CONTRACTS: Record<string, Contract> = {
  "annual-ac-maintenance-contract": {
    name: { en: "Annual AC Maintenance Contract", ar: "عقد صيانة تكييف سنوي" },
    topic: { en: "planned servicing for split, window and central air conditioners", ar: "صيانة دورية للمكيفات السبليت والشباك والمركزية" },
    services: [AC],
    includes: { en: ["Scheduled AC inspections", "Filter and coil care", "Drain line checks", "Fault visits"], ar: ["فحص دوري للمكيفات", "العناية بالفلاتر والملفات", "فحص خطوط التصريف", "زيارات الأعطال"] },
    faq: fixed(
      q("How often should AC units be serviced under a contract?", "كم مرة تتم صيانة المكيفات ضمن العقد؟", "It depends on usage and dust load. The visit schedule is agreed in your quotation.", "يعتمد ذلك على الاستخدام وكمية الغبار. يُتفق على جدول الزيارات في عرض السعر."),
      q("Are refrigerant and spare parts included?", "هل يشمل العقد الفريون وقطع الغيار؟", "Only if your written quotation says so.", "فقط إذا نص عرض السعر المكتوب على ذلك."),
    ),
  },
  "ac-cleaning-contract": {
    name: { en: "AC Cleaning Contract", ar: "عقد تنظيف المكيفات" },
    topic: { en: "recurring cleaning for indoor and outdoor AC units", ar: "تنظيف دوري للوحدات الداخلية والخارجية" },
    services: [AC],
    includes: { en: ["Filter cleaning", "Coil cleaning", "Drain tray cleaning", "Duct outlet cleaning"], ar: ["تنظيف الفلاتر", "تنظيف الملفات", "تنظيف حوض التصريف", "تنظيف فتحات الدكت"] },
    faq: fixed(
      q("Is AC cleaning the same as AC repair?", "هل تنظيف المكيف هو نفسه تصليحه؟", "No. Cleaning maintains airflow and hygiene; repairs fix faults and are quoted by scope.", "لا. التنظيف يحافظ على تدفق الهواء والنظافة، أما التصليح فيعالج الأعطال ويُسعَّر حسب العمل."),
      q("Can duct cleaning be added?", "هل يمكن إضافة تنظيف الدكت؟", "Yes, tell us how many outlets or rooms you have.", "نعم، أخبرنا بعدد الفتحات أو الغرف."),
    ),
  },
  "apartment-maintenance-contract": {
    name: { en: "Apartment Maintenance Contract", ar: "عقد صيانة الشقق" },
    topic: { en: "practical annual cover for studios and apartments", ar: "تغطية سنوية عملية للاستوديوهات والشقق" },
    services: CORE,
    home: true,
    includes: { en: ["AC maintenance", "Plumbing checks", "Electrical checks", "Small repairs"], ar: ["صيانة المكيفات", "فحص السباكة", "فحص الكهرباء", "إصلاحات صغيرة"] },
    faq: (packages) => {
      const p = sized(packages)[0];
      return [
        ...(p ? [q("What is the entry price for an apartment plan?", "ما أقل سعر لباقة الشقق؟",
          `The published ${p.nameEn} is AED ${aed(p.price!)} per year for studios and small apartments with up to ${p.maxAcUnits} AC units.`,
          `${p.nameAr} المعلنة بسعر ${aed(p.price!)} درهم في السنة للاستوديوهات والشقق الصغيرة حتى ${p.maxAcUnits} مكيفات.`)] : []),
        q("Is the landlord or tenant responsible?", "من المسؤول: المالك أم المستأجر؟", "Check your tenancy contract before subscribing.", "راجع عقد الإيجار قبل الاشتراك."),
      ];
    },
  },
  "building-cleaning-contract": {
    name: { en: "Building Cleaning Contract", ar: "عقد تنظيف المباني" },
    topic: { en: "scheduled cleaning for shared areas of buildings", ar: "تنظيف مجدول للمناطق المشتركة في المباني" },
    services: [],
    noCalculator: true,
    includes: { en: ["Lobbies and corridors", "Stairways", "Washrooms", "Shared glass surfaces"], ar: ["المداخل والممرات", "السلالم", "دورات المياه", "الأسطح الزجاجية المشتركة"] },
    faq: fixed(
      q("Is façade cleaning at height included?", "هل يشمل تنظيف الواجهات على ارتفاع؟", "Work at height is assessed and quoted separately.", "الأعمال على ارتفاع تُقيَّم وتُسعَّر بشكل منفصل."),
      q("What decides the price?", "ما الذي يحدد السعر؟", "Floor area, number of floors and cleaning frequency.", "المساحة وعدد الطوابق وعدد مرات التنظيف."),
    ),
  },
  "complete-home-maintenance-contract": {
    name: { en: "Complete Home Maintenance Contract", ar: "عقد صيانة شاملة للمنازل" },
    topic: { en: "one plan for AC, plumbing, electrical and handyman work at home", ar: "خطة واحدة للمكيفات والسباكة والكهرباء والصيانة العامة في المنزل" },
    services: HOME_SERVICES,
    home: true,
    includes: { en: ["AC preventive visits", "Plumbing checks", "Electrical checks", "Handyman tasks"], ar: ["زيارات وقائية للمكيفات", "فحص السباكة", "فحص الكهرباء", "أعمال الصيانة العامة"] },
    faq: (packages) => {
      const p = sized(packages)[0];
      return [
        q("What does a complete home plan combine?", "ماذا تجمع خطة المنزل الشاملة؟", "AC, plumbing, electrical and handyman services in one annual agreement.", "خدمات المكيفات والسباكة والكهرباء والصيانة العامة في اتفاقية سنوية واحدة."),
        ...(p ? [q("Are there ready-made home packages?", "هل توجد باقات منزلية جاهزة؟", `Yes, published packages start at AED ${aed(p.price!)} per year.`, `نعم، تبدأ الباقات المعلنة من ${aed(p.price!)} درهم في السنة.`)] : []),
      ];
    },
  },
  "corporate-maintenance-plans": {
    name: { en: "Corporate Maintenance Plans", ar: "باقات الصيانة للشركات والمؤسسات" },
    topic: { en: "annual maintenance for company offices, shops and facilities", ar: "صيانة سنوية لمكاتب الشركات ومحلاتها ومنشآتها" },
    services: HOME_SERVICES,
    includes: { en: ["AC maintenance", "Plumbing and electrical", "Handyman work", "Cleaning services"], ar: ["صيانة المكيفات", "السباكة والكهرباء", "الصيانة العامة", "خدمات التنظيف"] },
    faq: fixed(
      q("What do we receive after using the calculator?", "ماذا نستلم بعد استخدام الحاسبة؟", "A request with your branches and services that a specialist turns into a quotation.", "طلب بفروعكم وخدماتكم يحوله مختص إلى عرض سعر."),
      q("Do we need to give a TRN?", "هل يلزم رقم التسجيل الضريبي؟", "It is optional at the request stage.", "هو اختياري عند تقديم الطلب."),
    ),
  },
  "corrective-maintenance-contract": {
    name: { en: "Corrective Maintenance Contract", ar: "عقد الصيانة التصحيحية" },
    topic: { en: "attendance and repair when something breaks", ar: "الحضور والإصلاح عند حدوث عطل" },
    services: CORE,
    includes: { en: ["Fault diagnosis", "AC repair", "Leak and drain repair", "Electrical repair"], ar: ["تشخيص الأعطال", "تصليح المكيفات", "إصلاح التسريبات والتصريف", "إصلاحات الكهرباء"] },
    faq: fixed(
      q("How is it different from preventive maintenance?", "ما الفرق بينه وبين الصيانة الوقائية؟", "Corrective work responds to faults; preventive work is scheduled in advance.", "الصيانة التصحيحية تستجيب للأعطال، أما الوقائية فتُجدول مسبقاً."),
      q("Are call-outs unlimited?", "هل عدد البلاغات غير محدود؟", "The number of call-outs is stated in your quotation.", "عدد البلاغات مذكور في عرض السعر."),
    ),
  },
  "electrical-maintenance-contract": {
    name: { en: "Electrical Maintenance Contract", ar: "عقد صيانة كهرباء" },
    topic: { en: "routine checks and fault attendance for electrical systems", ar: "فحص دوري ومعالجة أعطال الأنظمة الكهربائية" },
    services: ["ELECTRICAL"],
    includes: { en: ["Distribution board checks", "Lighting repairs", "Sockets and switches", "Fault finding"], ar: ["فحص لوحات التوزيع", "إصلاح الإنارة", "المقابس والمفاتيح", "تحديد الأعطال"] },
    faq: fixed(
      q("Does the contract include rewiring?", "هل يشمل العقد إعادة التمديدات؟", "Rewiring is project work and is quoted separately.", "إعادة التمديدات مشروع مستقل وتُسعَّر بشكل منفصل."),
      q("Can lighting for several sites be covered?", "هل يمكن تغطية إنارة عدة مواقع؟", "Yes, add each branch in the calculator.", "نعم، أضف كل فرع في الحاسبة."),
    ),
  },
  "multi-branch-maintenance-contract": {
    name: { en: "Multi-Branch Maintenance Contract", ar: "عقود الصيانة متعددة الفروع" },
    topic: { en: "one annual agreement for businesses with several UAE locations", ar: "اتفاقية سنوية واحدة للشركات ذات المواقع المتعددة في الإمارات" },
    services: HOME_SERVICES,
    includes: { en: ["Per-branch scope", "AC maintenance", "Plumbing and electrical", "Handyman work"], ar: ["نطاق عمل لكل فرع", "صيانة المكيفات", "السباكة والكهرباء", "الصيانة العامة"] },
    faq: fixed(
      q("How is a multi-branch contract priced?", "كيف يُسعَّر عقد الفروع المتعددة؟", "Each branch has a fixed yearly price based on its services.", "لكل فرع سعر سنوي ثابت حسب خدماته."),
      q("Can branches be in different emirates?", "هل يمكن أن تكون الفروع في إمارات مختلفة؟", "Yes, choose the emirate for each branch. Coverage is confirmed in the quotation.", "نعم، اختر الإمارة لكل فرع. وتُؤكَّد التغطية في عرض السعر."),
    ),
  },
  "office-maintenance-contract": {
    name: { en: "Office Maintenance Contract", ar: "عقد صيانة المكاتب" },
    topic: { en: "keeping workspaces comfortable and working", ar: "إبقاء أماكن العمل مريحة وجاهزة" },
    services: HOME_SERVICES,
    includes: { en: ["AC maintenance", "Electrical and lighting", "Pantry and washroom plumbing", "Handyman work"], ar: ["صيانة المكيفات", "الكهرباء والإنارة", "سباكة المطبخ ودورات المياه", "الصيانة العامة"] },
    faq: fixed(
      q("Can visits happen outside office hours?", "هل يمكن تنفيذ الزيارات خارج ساعات الدوام؟", "Ask for your preferred times; any surcharge is stated in the quotation.", "حدد الأوقات التي تفضلها، وأي رسوم إضافية تُذكر في عرض السعر."),
      q("Can one contract cover several offices?", "هل يغطي عقد واحد عدة مكاتب؟", "Yes, add each office as a branch.", "نعم، أضف كل مكتب كفرع."),
    ),
  },
  "plumbing-maintenance-contract": {
    name: { en: "Plumbing Maintenance Contract", ar: "عقد صيانة سباكة" },
    topic: { en: "upkeep for bathrooms, kitchens, pumps and drains", ar: "العناية بالحمامات والمطابخ والمضخات والمصارف" },
    services: ["PLUMBING"],
    includes: { en: ["Leak checks", "Drain clearing", "Fixture repairs", "Water heater checks"], ar: ["فحص التسريبات", "تسليك المصارف", "إصلاح التركيبات", "فحص السخانات"] },
    faq: fixed(
      q("Which plumbing problems can the contract cover?", "ما مشاكل السباكة التي يغطيها العقد؟", "Common leaks, blockages and fixture faults, as listed in your quotation.", "التسريبات والانسدادات وأعطال التركيبات الشائعة، حسب المذكور في عرض السعر."),
      q("Are replacement fixtures included?", "هل تشمل القطع البديلة؟", "Materials are priced separately unless the quotation includes them.", "المواد تُسعَّر بشكل منفصل ما لم يشملها عرض السعر."),
    ),
  },
  "preventive-maintenance-contract": {
    name: { en: "Preventive Maintenance Contract", ar: "عقد الصيانة الوقائية" },
    topic: { en: "scheduled visits that aim to catch faults early", ar: "زيارات مجدولة لاكتشاف الأعطال مبكراً" },
    services: CORE,
    includes: { en: ["Planned inspections", "AC servicing", "Plumbing checks", "Electrical checks"], ar: ["فحوصات مخططة", "صيانة المكيفات", "فحص السباكة", "فحص الكهرباء"] },
    faq: fixed(
      q("What is preventive maintenance?", "ما هي الصيانة الوقائية؟", "Scheduled inspection and servicing carried out before equipment fails.", "فحص وصيانة مجدولان قبل أن تتعطل الأجهزة."),
      q("Does it remove the need for repairs?", "هل تلغي الحاجة إلى الإصلاح؟", "No. It can reduce breakdowns, but repairs may still be needed.", "لا. تقلل الأعطال، لكن قد تظل بعض الإصلاحات لازمة."),
    ),
  },
  "residential-annual-maintenance-plans": {
    name: { en: "Residential Annual Maintenance Plans", ar: "باقات الصيانة المنزلية السنوية" },
    topic: { en: "ready-made yearly plans for homes", ar: "باقات سنوية جاهزة للمنازل" },
    services: CORE,
    home: true,
    includes: { en: ["AC maintenance", "Plumbing checks", "Electrical checks", "Handyman work"], ar: ["صيانة المكيفات", "فحص السباكة", "فحص الكهرباء", "الصيانة العامة"] },
    faq: (packages) => {
      const list = sized(packages);
      return [
        ...(list.length ? [q("Which residential plan should I choose?", "أي باقة منزلية أختار؟",
          `${list.map((p) => `${firstWord(p.nameEn)} suits up to ${p.maxAcUnits} AC units`).join(", ")}, subject to property type.`,
          `${list.map((p) => `${p.nameAr} حتى ${p.maxAcUnits} مكيفات`).join("، ")}، حسب نوع العقار.`)] : []),
        q("Do call-outs include the repair?", "هل تشمل بلاغات الأعطال الإصلاح؟", "Call-outs cover attendance and inspection; check the package terms for repairs.", "البلاغ يشمل الحضور والفحص، وراجع شروط الباقة بخصوص الإصلاح."),
      ];
    },
  },
  "restaurant-maintenance-contract": {
    name: { en: "Restaurant Maintenance Contract", ar: "عقد صيانة المطاعم" },
    topic: { en: "maintenance for dining areas, kitchens and washrooms", ar: "صيانة صالات الطعام والمطابخ ودورات المياه" },
    services: CORE,
    includes: { en: ["AC maintenance", "Drain clearing", "Electrical checks", "Ventilation care"], ar: ["صيانة المكيفات", "تسليك المصارف", "فحص الكهرباء", "العناية بالتهوية"] },
    faq: fixed(
      q("Does it include kitchen appliances?", "هل يشمل أجهزة المطبخ؟", "Specialist kitchen equipment is not assumed; list it so we can confirm.", "معدات المطبخ المتخصصة غير مشمولة تلقائياً، اذكرها لنؤكد."),
      q("How are urgent blockages handled?", "كيف تُعالج الانسدادات العاجلة؟", "Call or WhatsApp us; attendance terms are set in your contract.", "اتصل بنا أو راسلنا على واتساب، وشروط الحضور محددة في عقدك."),
    ),
  },
  "retail-shop-maintenance-contract": {
    name: { en: "Retail Shop Maintenance Contract", ar: "عقد صيانة المحلات التجارية" },
    topic: { en: "upkeep that keeps shop floors cool and well lit", ar: "صيانة تبقي صالة المحل باردة ومضاءة" },
    services: [AC, "ELECTRICAL", "HANDYMAN"],
    includes: { en: ["AC maintenance", "Lighting repairs", "Washroom plumbing", "Painting touch-ups"], ar: ["صيانة المكيفات", "إصلاح الإنارة", "سباكة دورة المياه", "رتوش الدهان"] },
    faq: fixed(
      q("Can work be done without closing the shop?", "هل يمكن العمل دون إغلاق المحل؟", "Tell us your opening hours so visits can be planned around them.", "أخبرنا بساعات العمل لنرتب الزيارات حولها."),
      q("Do you cover shops inside malls?", "هل تخدمون المحلات داخل المراكز التجارية؟", "Mall access rules and permits need to be shared before quoting.", "يلزم إطلاعنا على قواعد الدخول والتصاريح في المركز قبل التسعير."),
    ),
  },
  "ventilation-system-maintenance-contract": {
    name: { en: "Ventilation System Maintenance Contract", ar: "عقد صيانة أنظمة التهوية" },
    topic: { en: "servicing for extract fans, ducts and fresh air systems", ar: "صيانة مراوح الشفط والدكت وأنظمة الهواء النقي" },
    services: ["DUCT_OPENING"],
    includes: { en: ["Fan checks", "Duct outlet cleaning", "Filter care", "Airflow inspection"], ar: ["فحص المراوح", "تنظيف فتحات الدكت", "العناية بالفلاتر", "فحص تدفق الهواء"] },
    faq: fixed(
      q("Is ventilation covered by an AC contract?", "هل يشمل عقد المكيفات التهوية؟", "Not automatically. List fans and ducts so they are included.", "ليس تلقائياً. اذكر المراوح والدكت لتُشمل."),
      q("Do you service kitchen exhaust?", "هل تخدمون شفاطات المطابخ؟", "Describe the system and we will confirm the scope.", "صف النظام وسنؤكد نطاق العمل."),
    ),
  },
  "villa-maintenance-contract": {
    name: { en: "Villa Maintenance Contract", ar: "عقد صيانة الفلل" },
    topic: { en: "year-round care for villas with multiple AC units and bathrooms", ar: "عناية طوال العام بالفلل ذات المكيفات والحمامات المتعددة" },
    services: HOME_SERVICES,
    home: true,
    includes: { en: ["AC maintenance", "Pumps and plumbing", "Electrical checks", "Painting and handyman"], ar: ["صيانة المكيفات", "المضخات والسباكة", "فحص الكهرباء", "الدهان والصيانة العامة"] },
    faq: (packages) => {
      const list = sized(packages).slice(-2);
      return [
        ...(list.length === 2 ? [q("Which package fits a villa?", "أي باقة تناسب الفيلا؟",
          `${firstWord(list[0].nameEn)} covers up to ${list[0].maxAcUnits} AC units and ${firstWord(list[1].nameEn)} up to ${list[1].maxAcUnits}; larger villas need a custom quote.`,
          `${list[0].nameAr} تغطي حتى ${list[0].maxAcUnits} مكيفات و${list[1].nameAr} حتى ${list[1].maxAcUnits}، والفلل الأكبر تحتاج عرض سعر خاصاً.`)] : []),
        q("Can a maid room or majlis be included?", "هل تشمل غرفة الخادمة أو المجلس؟", "Yes, mention all rooms so the scope is accurate.", "نعم، اذكر كل الغرف ليكون نطاق العمل دقيقاً."),
      ];
    },
  },
  "water-tank-cleaning-contract": {
    name: { en: "Water Tank Cleaning Contract", ar: "عقد تنظيف خزانات المياه" },
    topic: { en: "planned cleaning of overhead and ground water tanks", ar: "تنظيف مخطط للخزانات العلوية والأرضية" },
    services: ["WATER_TANK"],
    includes: { en: ["Tank draining", "Interior cleaning", "Disinfection", "Visual condition check"], ar: ["تفريغ الخزان", "التنظيف الداخلي", "التعقيم", "فحص بصري للحالة"] },
    faq: fixed(
      q("How often should a water tank be cleaned?", "كم مرة يُنظف خزان المياه؟", "Follow the rules of your local authority or building management; many owners plan it twice a year.", "اتبع تعليمات الجهة المحلية أو إدارة المبنى، وكثير من الملاك ينظفونه مرتين في السنة."),
      q("What details are needed?", "ما المعلومات المطلوبة؟", "Number of tanks, capacity and access.", "عدد الخزانات وسعتها وطريقة الوصول إليها."),
    ),
  },
};

export const contractFor = (slug: string): Contract | null => (Object.hasOwn(CONTRACTS, slug) ? CONTRACTS[slug] : null);

export function contractFaq(c: Contract, packages: Packages, lang: Lang): { q: string; a: string }[] {
  const vat = q("Is the price shown before VAT?", "هل الأسعار قبل ضريبة القيمة المضافة؟",
    "Annual contract estimates are in AED, excluding VAT. A specialist confirms every quotation.", "تقديرات العقود السنوية بالدرهم وقبل الضريبة، ويؤكد مختص كل عرض سعر.");
  return [...c.faq(packages), ...(c.noCalculator ? [] : [vat])].map((f) => ({ q: f.q[lang], a: f.a[lang] }));
}

// The pages were created in the admin with one sentence that only swaps the name. Until someone writes their own there, the page's own
// description is used; anything typed in the admin wins.
const isAutoDescription = (text: string) =>
  !text.trim() || /^Book .+ with OSTA Services across the UAE\. Clear pricing and certified technicians\.$/.test(text.trim()) || /^احجز .+ مع خدمات [آا]سطا في جميع أنحاء الإمارات\. أسعار واضحة وفنيون معتمدون\.$/.test(text.trim());

export function contractDescription(c: Contract, fromAdmin: string, lang: Lang): string {
  if (!isAutoDescription(fromAdmin)) return fromAdmin;
  if (lang === "ar") return `${c.name.ar} في الإمارات: ${c.topic.ar}. اطلب عرض سعر سنوي من خدمات أسطا.`;
  return `${c.name.en} across the UAE: ${c.topic.en}. ${c.noCalculator ? "" : "Add your locations and services and "}${c.noCalculator ? "Request" : "request"} a yearly quotation from OSTA Services.`;
}
