import type { Lang } from "@/lib/amcCalc";

// All the words of the AMC calculator, English and Arabic. The Arabic is a working translation and should be reviewed by OSTA before launch.
const en = {
  pageTitle: "Annual Maintenance Contract Calculator",
  metaDescription: "Get a preliminary annual maintenance contract estimate for your company's branches in the UAE: AC, plumbing, electrical, handyman and more.",
  heroTitle: "Annual Maintenance Contract calculator",
  heroText: "Add your branches and the services you need, and see a preliminary yearly cost straight away. Prices are in AED, excluding VAT.",
  heroPoints: ["Fixed yearly price per branch", "Preliminary estimate PDF by e-mail", "A specialist confirms every quotation"],
  loading: "Loading the calculator…",
  loadFailed: "We could not load the calculator. Please check your connection and try again.",
  retry: "Try again",
  stepCompany: "Company details",
  stepBranches: "Branches and services",
  stepSend: "Review and send",
  legalName: "Company legal name", companyType: "Company type", contactName: "Contact person", jobTitle: "Job title (optional)", email: "Work e-mail", mobile: "Mobile number",
  website: "Website (optional)", trn: "Tax registration number, TRN (optional)", choose: "Choose…",
  branch: "Branch", branchName: "Branch name", branchType: "Branch type", emirate: "Emirate", address: "Address", mapUrl: "Google Maps link (optional)", siteContact: "On-site contact (optional)",
  sitePhone: "On-site phone (optional)", inspectionDate: "Preferred inspection date (optional)", branchNotes: "Notes for this branch (optional)",
  addBranch: "Add another branch", removeBranch: "Remove branch", duplicateBranch: "Copy this branch", maxBranches: "You can add up to 50 branches here. For more, contact us.",
  services: "Services", servicesHelp: "Tick every service you want in the contract.", whatsIncluded: "What's included", quantity: "Quantity", visits: "Visits per year", visitsFixed: "Once a year",
  dontKnow: "I don't know the quantity: inspect first", handymanHours: "Includes {h} hours per visit.", area: "Area, rooms or sections", describe: "Describe the work", lineNotes: "Notes (optional)",
  photos: "Site photos (optional)", photosHelp: "JPG, PNG or WebP, up to 6 MB each. They help us prepare the quotation.", addPhotos: "Add photos", removePhoto: "Remove", uploading: "Uploading…",
  photoFailed: "Could not upload this photo.", photosOn: "Attached to this branch",
  yourEstimate: "Your estimate", estimateEmpty: "Choose an emirate and complete a service to see your estimate.", updating: "Updating…", perVisit: "per visit", perYear: "per year",
  unit: "unit", units: "units", visitsShort: "visits", manualLine: "Quoted after inspection", unknownLine: "Quantity unknown: inspection needed", noPriceLine: "We will quote this for you",
  branchTotal: "Branch total", subtotal: "Annual total (excl. VAT)", vat: "VAT", total: "Total (incl. VAT)", rangeLabel: "Indicative annual total (excl. VAT)", rangeTo: "to",
  inspectionNote: "Some items need an inspection before we can confirm the price.", estimateFailed: "We could not calculate the estimate just now.", disclaimer:
    "This is an indicative estimate based on the information provided. It is not a final quotation, and the final price may change after inspection, site conditions and scope confirmation.",
  notes: "Anything else we should know? (optional)", consent: "I agree to the processing of my details as described in the", privacyPolicy: "Privacy Policy", consentRequired: "Please accept to continue.",
  verifyEmail: "Verify your e-mail", verifyText: "We send a 6-digit code to {email} to make sure it is yours.", sendCode: "Send code", resendIn: "Resend in {s}s", resend: "Send a new code",
  codeLabel: "6-digit code", verify: "Verify", verified: "E-mail verified", changeEmailNote: "You changed the e-mail: please verify it again.", codeSent: "Code sent. It is valid for {m} minutes.",
  submit: "Send my request", submitting: "Sending…", downloadPdf: "Download the preliminary estimate (PDF)", preparing: "Preparing…", needBranch: "Complete at least one branch to download the estimate.",
  saveLater: "Save and continue later", saveText: "Save this form and get a link by e-mail to continue within {d} days.", saveSend: "Save and e-mail me the link", saved: "Saved. We e-mailed you a link to continue.",
  savedNoMail: "Saved. Your form is kept on this device for {d} days.", saving: "Saving…", resumeTitle: "You have a saved form", resumeText: "Continue where you stopped, or start again.", resumeBtn: "Continue saved form", startOver: "Start again",
  resumeFailed: "This saved form was not found or has expired.", resumed: "Your saved form is back.",
  fixThese: "Please check the highlighted details before sending.",
  p: {
    legalName: "Enter your company's legal name.", companyType: "Choose the company type.", contactName: "Enter the contact person's name.", email: "Enter a valid e-mail address.",
    mobile: "Enter a UAE mobile number, for example +971 50 123 4567.", trn: "A TRN has 15 digits.", branchName: "Give this branch a name.", emirate: "Choose the emirate.", address: "Enter the branch address.",
    mapUrl: "Enter a full link starting with https://", contactPhone: "Enter a UAE phone number, for example +971 4 123 4567.", inspectionDate: "Choose a valid date.", noServices: "Choose at least one service.",
    lineIncomplete: "Complete the quantity and visits for this service.", notVerified: "Please verify your e-mail first.",
  },
  errors: {
    network: "We could not reach the server. Check your connection and try again.", rate_limited: "Too many attempts. Please wait a moment and try again.", too_soon: "Please wait before asking for another code.",
    invalid_code: "That code is not right.", locked: "Too many wrong codes. Please request a new one.", not_verified: "Please verify your e-mail first.", generic: "Something went wrong. Please try again.",
    pricing_unavailable: "Prices are not available right now. Please contact us.", too_many: "You reached the maximum number of photos.", invalid_file: "Only JPG, PNG and WebP photos can be uploaded.",
  },
  doneTitle: "Request received", doneText: "Thank you. Your reference number is", doneEmail: "We sent your preliminary estimate to {email}. A specialist will contact you soon.",
  doneDownload: "Download your estimate (PDF)", doneNew: "Start a new estimate", doneNext: "What happens next",
  doneSteps: ["We review your request and your site photos.", "If needed, we book a free inspection.", "You receive a formal quotation to approve."],
  close: "Close", included: "Included", notIncluded: "Not included", conditions: "Conditions", nothingListed: "The scope for this service will be confirmed in your quotation.",
  stickyTotal: "Estimate", jump: "See estimate", dir: "ltr",
};
export type Copy = typeof en;

const ar: Copy = {
  pageTitle: "حاسبة عقد الصيانة السنوي",
  metaDescription: "احصل على تقدير مبدئي لعقد الصيانة السنوي لفروع شركتك في الإمارات: التكييف والسباكة والكهرباء والصيانة العامة وغيرها.",
  heroTitle: "حاسبة عقد الصيانة السنوي",
  heroText: "أضف فروعك والخدمات التي تحتاجها وشاهد التكلفة السنوية المبدئية فوراً. الأسعار بالدرهم الإماراتي وقبل ضريبة القيمة المضافة.",
  heroPoints: ["سعر سنوي ثابت لكل فرع", "ملف PDF بالتقدير المبدئي على بريدك", "مختص يؤكد كل عرض سعر"],
  loading: "جارٍ تحميل الحاسبة…",
  loadFailed: "تعذر تحميل الحاسبة. تحقق من اتصالك وحاول مرة أخرى.",
  retry: "حاول مرة أخرى",
  stepCompany: "بيانات الشركة",
  stepBranches: "الفروع والخدمات",
  stepSend: "المراجعة والإرسال",
  legalName: "الاسم القانوني للشركة", companyType: "نوع الشركة", contactName: "الشخص المسؤول", jobTitle: "المسمى الوظيفي (اختياري)", email: "البريد الإلكتروني للعمل", mobile: "رقم الجوال",
  website: "الموقع الإلكتروني (اختياري)", trn: "رقم التسجيل الضريبي (اختياري)", choose: "اختر…",
  branch: "الفرع", branchName: "اسم الفرع", branchType: "نوع الفرع", emirate: "الإمارة", address: "العنوان", mapUrl: "رابط خرائط جوجل (اختياري)", siteContact: "المسؤول في الموقع (اختياري)",
  sitePhone: "هاتف الموقع (اختياري)", inspectionDate: "موعد المعاينة المفضل (اختياري)", branchNotes: "ملاحظات عن هذا الفرع (اختياري)",
  addBranch: "إضافة فرع آخر", removeBranch: "حذف الفرع", duplicateBranch: "نسخ هذا الفرع", maxBranches: "يمكنك إضافة حتى 50 فرعاً هنا. للمزيد تواصل معنا.",
  services: "الخدمات", servicesHelp: "حدد كل خدمة تريدها في العقد.", whatsIncluded: "ما الذي تشمله", quantity: "الكمية", visits: "عدد الزيارات في السنة", visitsFixed: "مرة في السنة",
  dontKnow: "لا أعرف الكمية: يرجى المعاينة أولاً", handymanHours: "تشمل {h} ساعات في كل زيارة.", area: "المساحة أو الغرف أو الأقسام", describe: "صف العمل المطلوب", lineNotes: "ملاحظات (اختياري)",
  photos: "صور الموقع (اختياري)", photosHelp: "JPG أو PNG أو WebP، حتى 6 ميجابايت للصورة. تساعدنا في إعداد عرض السعر.", addPhotos: "إضافة صور", removePhoto: "حذف", uploading: "جارٍ الرفع…",
  photoFailed: "تعذر رفع هذه الصورة.", photosOn: "مرفقة بهذا الفرع",
  yourEstimate: "تقديرك", estimateEmpty: "اختر الإمارة وأكمل خدمة واحدة لترى التقدير.", updating: "جارٍ التحديث…", perVisit: "للزيارة", perYear: "في السنة",
  unit: "وحدة", units: "وحدات", visitsShort: "زيارات", manualLine: "يُسعَّر بعد المعاينة", unknownLine: "الكمية غير معروفة: المعاينة مطلوبة", noPriceLine: "سنقوم بتسعيرها لك",
  branchTotal: "إجمالي الفرع", subtotal: "الإجمالي السنوي (قبل الضريبة)", vat: "ضريبة القيمة المضافة", total: "الإجمالي (شامل الضريبة)", rangeLabel: "الإجمالي السنوي التقريبي (قبل الضريبة)", rangeTo: "إلى",
  inspectionNote: "بعض البنود تحتاج معاينة قبل أن نؤكد السعر.", estimateFailed: "تعذر حساب التقدير الآن.", disclaimer:
    "هذا تقدير استرشادي مبني على المعلومات المقدمة، وليس عرض سعر نهائياً. قد يتغير السعر النهائي بعد المعاينة وظروف الموقع وتأكيد نطاق العمل.",
  notes: "هل هناك أي شيء آخر نحتاج معرفته؟ (اختياري)", consent: "أوافق على معالجة بياناتي كما هو موضح في", privacyPolicy: "سياسة الخصوصية", consentRequired: "يرجى الموافقة للمتابعة.",
  verifyEmail: "تأكيد البريد الإلكتروني", verifyText: "نرسل رمزاً من 6 أرقام إلى {email} للتأكد أنه بريدك.", sendCode: "إرسال الرمز", resendIn: "إعادة الإرسال بعد {s} ث", resend: "إرسال رمز جديد",
  codeLabel: "الرمز المكوّن من 6 أرقام", verify: "تأكيد", verified: "تم تأكيد البريد", changeEmailNote: "غيّرت البريد: يرجى تأكيده من جديد.", codeSent: "تم إرسال الرمز، وهو صالح لمدة {m} دقائق.",
  submit: "إرسال طلبي", submitting: "جارٍ الإرسال…", downloadPdf: "تنزيل التقدير المبدئي (PDF)", preparing: "جارٍ التجهيز…", needBranch: "أكمل فرعاً واحداً على الأقل لتنزيل التقدير.",
  saveLater: "احفظ وأكمل لاحقاً", saveText: "احفظ هذا النموذج واحصل على رابط بالبريد لتكمل خلال {d} يوماً.", saveSend: "احفظ وأرسل الرابط إلى بريدي", saved: "تم الحفظ. أرسلنا إليك رابط المتابعة بالبريد.",
  savedNoMail: "تم الحفظ. يبقى نموذجك على هذا الجهاز لمدة {d} يوماً.", saving: "جارٍ الحفظ…", resumeTitle: "لديك نموذج محفوظ", resumeText: "أكمل من حيث توقفت أو ابدأ من جديد.", resumeBtn: "متابعة النموذج المحفوظ", startOver: "ابدأ من جديد",
  resumeFailed: "لم يتم العثور على هذا النموذج المحفوظ أو انتهت صلاحيته.", resumed: "عاد نموذجك المحفوظ.",
  fixThese: "يرجى مراجعة الحقول المميزة قبل الإرسال.",
  p: {
    legalName: "أدخل الاسم القانوني للشركة.", companyType: "اختر نوع الشركة.", contactName: "أدخل اسم الشخص المسؤول.", email: "أدخل بريداً إلكترونياً صحيحاً.",
    mobile: "أدخل رقم جوال إماراتياً، مثل ‎+971 50 123 4567‎.", trn: "رقم التسجيل الضريبي من 15 رقماً.", branchName: "أعطِ هذا الفرع اسماً.", emirate: "اختر الإمارة.", address: "أدخل عنوان الفرع.",
    mapUrl: "أدخل رابطاً كاملاً يبدأ بـ https://", contactPhone: "أدخل رقم هاتف إماراتياً، مثل ‎+971 4 123 4567‎.", inspectionDate: "اختر تاريخاً صحيحاً.", noServices: "اختر خدمة واحدة على الأقل.",
    lineIncomplete: "أكمل الكمية وعدد الزيارات لهذه الخدمة.", notVerified: "يرجى تأكيد بريدك الإلكتروني أولاً.",
  },
  errors: {
    network: "تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.", rate_limited: "محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.", too_soon: "يرجى الانتظار قبل طلب رمز آخر.",
    invalid_code: "هذا الرمز غير صحيح.", locked: "أخطأت في الرمز مرات كثيرة. اطلب رمزاً جديداً.", not_verified: "يرجى تأكيد بريدك الإلكتروني أولاً.", generic: "حدث خطأ. يرجى المحاولة مرة أخرى.",
    pricing_unavailable: "الأسعار غير متاحة الآن. يرجى التواصل معنا.", too_many: "وصلت إلى الحد الأقصى لعدد الصور.", invalid_file: "يمكن رفع صور JPG وPNG وWebP فقط.",
  },
  doneTitle: "تم استلام طلبك", doneText: "شكراً لك. رقم مرجع طلبك هو", doneEmail: "أرسلنا تقديرك المبدئي إلى {email}. سيتواصل معك أحد المختصين قريباً.",
  doneDownload: "تنزيل تقديرك (PDF)", doneNew: "ابدأ تقديراً جديداً", doneNext: "ماذا بعد؟",
  doneSteps: ["نراجع طلبك وصور الموقع.", "عند الحاجة نحجز معاينة مجانية.", "تصلك عروض السعر الرسمية للموافقة عليها."],
  close: "إغلاق", included: "ما يشمله", notIncluded: "ما لا يشمله", conditions: "الشروط", nothingListed: "سيتم تأكيد نطاق هذه الخدمة في عرض السعر.",
  stickyTotal: "التقدير", jump: "عرض التقدير", dir: "rtl",
};

export const COPY: Record<Lang, Copy> = { en, ar };
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

// The same calculator for a house or flat: "property" instead of branch and company.
export function homeCopy(lang: Lang): Copy {
  const base = COPY[lang];
  if (lang === "ar") {
    return {
      ...base, stepCompany: "بياناتك", stepBranches: "العقار والخدمات", legalName: "الاسم", email: "البريد الإلكتروني", branch: "العقار", branchName: "نوع العقار",
      addBranch: "إضافة عقار آخر", removeBranch: "حذف العقار", duplicateBranch: "نسخ هذا العقار", branchNotes: "ملاحظات عن هذا العقار (اختياري)",
      photosOn: "مرفقة بهذا العقار", maxBranches: "يمكنك إضافة حتى 50 عقاراً هنا. للمزيد تواصل معنا.", branchTotal: "إجمالي العقار", needBranch: "أكمل بيانات عقار واحد على الأقل لتنزيل التقدير.",
      p: { ...base.p, legalName: "أدخل اسمك.", branchName: "اختر نوع العقار.", address: "أدخل عنوان العقار." },
    };
  }
  return {
    ...base, stepCompany: "Your details", stepBranches: "Property and services", legalName: "Your name", email: "E-mail", branch: "Property", branchName: "Property type",
    addBranch: "Add another property", removeBranch: "Remove property", duplicateBranch: "Copy this property", branchNotes: "Notes for this property (optional)",
    photosOn: "Attached to this property", maxBranches: "You can add up to 50 properties here. For more, contact us.", branchTotal: "Property total", needBranch: "Complete at least one property to download the estimate.",
    p: { ...base.p, legalName: "Enter your name.", branchName: "Choose the property type.", address: "Enter the property address." },
  };
}
