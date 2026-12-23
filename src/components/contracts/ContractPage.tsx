"use client";

import { MessageCircle, Phone } from "lucide-react";
import { MarketingNav } from "@/components/MarketingNav";
import { MarketingFooter } from "@/components/MarketingFooter";
import Link from "@/components/LocaleLink";
import { AmcCalculatorBody } from "@/app/amc-calculator/AmcCalculator";
import calc from "@/app/amc-calculator/calculator.module.css";
import s from "@/app/book/booking.module.css";
import c from "./contract.module.css";
import { useLanguage } from "@/lib/language-context";
import { useSite } from "@/lib/site-context";
import { whatsappUrl } from "@/lib/quickBooking";
import { CONTRACTS, contractFaq, contractFor } from "@/lib/contractPages";
import type { MaintenancePackage } from "@/lib/api";

type Text = { en: string; ar: string };
type Props = { slug: string; heading: Text; about: { heading: Text; body: Text } | null; packages: MaintenancePackage[] };

const TICKER: Text = {
  en: "AC maintenance ◆ Plumbing ◆ Electrical ◆ Handyman ◆ Water tanks ◆ Drain cleaning ◆ Duct cleaning ◆ Painting ◆ ",
  ar: "صيانة المكيفات ◆ السباكة ◆ الكهرباء ◆ الصيانة العامة ◆ خزانات المياه ◆ تسليك المصارف ◆ تنظيف الدكت ◆ الدهان ◆ ",
};

const BENEFITS: { title: Text; text: Text }[] = [
  { title: { en: "Scheduled preventive maintenance", ar: "صيانة وقائية مجدولة" }, text: { en: "Planned visits that help keep equipment efficient and reduce the chance of breakdowns.", ar: "زيارات مخططة تساعد على كفاءة الأجهزة وتقلل احتمال الأعطال." } },
  { title: { en: "Priority service", ar: "أولوية في الخدمة" }, text: { en: "Contract customers get priority for appointments and technician allocation over one-off requests.", ar: "لعملاء العقود أولوية في المواعيد وتخصيص الفنيين على الطلبات المنفردة." } },
  { title: { en: "Emergency support", ar: "دعم الطوارئ" }, text: { en: "You can request urgent attendance for a sudden fault, prioritised by contract level and team availability.", ar: "يمكنك طلب حضور عاجل لعطل مفاجئ، حسب مستوى العقد وتوفر الفريق." } },
  { title: { en: "Faster response time", ar: "استجابة أسرع" }, text: { en: "Target response times can be agreed in advance according to your plan.", ar: "يمكن الاتفاق مسبقاً على زمن استجابة مستهدف حسب خطتك." } },
  { title: { en: "Better cost control", ar: "تحكم أفضل في التكلفة" }, text: { en: "A clear yearly budget and fewer surprise expenses caused by neglected maintenance.", ar: "ميزانية سنوية واضحة ومفاجآت أقل بسبب إهمال الصيانة." } },
  { title: { en: "Digital maintenance records", ar: "سجل صيانة إلكتروني" }, text: { en: "An electronic history of visits, faults and repairs.", ar: "سجل إلكتروني للزيارات والأعطال والإصلاحات." } },
  { title: { en: "Dedicated customer support", ar: "دعم مخصص للعملاء" }, text: { en: "Easier follow-up on requests, bookings and questions.", ar: "متابعة أسهل للطلبات والحجوزات والأسئلة." } },
  { title: { en: "Year-round peace of mind", ar: "راحة بال طوال العام" }, text: { en: "One accountable company looking after your maintenance all year.", ar: "شركة واحدة مسؤولة عن صيانتك طوال العام." } },
];

export function ContractPage({ slug, heading, about, packages }: Props) {
  const { lang } = useLanguage();
  const { settings } = useSite();
  const contract = contractFor(slug)!;
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const phone = settings.phone || "+971 56 867 6036";
  const article = /s$/.test(contract.name.en) ? "" : /^[AEIOU]/.test(contract.name.en) ? "an " : "a ";
  const lead = t(
    `OSTA Services offers ${article}${contract.name.en} for ${contract.topic.en}, in Dubai, Abu Dhabi, Sharjah, Ajman, Al Ain, Umm Al Quwain, Ras Al Khaimah and Fujairah. ${contract.noCalculator ? "Contact us to request a yearly quotation." : "Add your locations below to request a yearly quotation."}`,
    `تقدّم خدمات أسطا ${contract.name.ar}: ${contract.topic.ar}، في دبي وأبوظبي والشارقة وعجمان والعين وأم القيوين ورأس الخيمة والفجيرة. ${contract.noCalculator ? "تواصل معنا لطلب عرض سعر سنوي." : "أضف مواقعك أدناه لطلب عرض سعر سنوي."}`,
  );
  const quote = whatsappUrl(settings.whatsapp, t(`Hello, I would like a yearly quotation for the ${contract.name.en}.`, `مرحباً، أريد عرض سعر سنوي لـ${contract.name.ar}.`));
  const ticker = TICKER[lang].repeat(3);

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className={s.root}>
        <div className={s.hero}>
          <div className={s.heroText}>
            <h1 className={s.title}>{heading[lang]}</h1>
            <p className={s.lead}>{lead}</p>
            <div className={s.row}>
              {contract.noCalculator
                ? <a className={s.go} href={quote} target="_blank" rel="noopener noreferrer">{t("Request a quotation", "اطلب عرض سعر")}</a>
                : <a className={s.go} href="#calc">{t("Build my contract", "صمّم عقدك")}</a>}
              <a className={`${s.pick} ${c.call}`} href={`tel:${phone.replace(/\s/g, "")}`}><Phone size={18} aria-hidden /> {t("Call us", "اتصل بنا")}</a>
              <a className={`${s.go} ${s.whatsapp}`} href={whatsappUrl(settings.whatsapp, "")} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden /> {t("WhatsApp", "واتساب")}</a>
            </div>
          </div>
          <div className={s.mascot}>
            <svg className={s.hud} viewBox="0 0 260 260" aria-hidden="true">
              <circle className={s.ring1} cx="130" cy="130" r="122" stroke="#6EC6FF" strokeDasharray="4 10" />
              <circle className={s.ring2} cx="130" cy="130" r="108" stroke="#F5821F" strokeWidth="4" strokeDasharray="150 60 40 60" />
            </svg>
            <div className={s.face}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/booking-mascot.webp" width={392} height={423} fetchPriority="high" alt={t("OSTA Services technician", "فني خدمات أسطا")} />
            </div>
          </div>
        </div>
        <div className={c.tick} aria-hidden="true"><div><span>{ticker}</span><span>{ticker}</span></div></div>

        {!contract.noCalculator && (
          <section id="calc" className={c.calc}>
            <h2 className={c.title}>{contract.home ? t("Annual maintenance cost calculator", "حاسبة تكلفة الصيانة السنوية") : t("Corporate AMC cost calculator", "حاسبة تكلفة عقد الصيانة للشركات")}</h2>
            <p className={c.intro}>{contract.home
              ? t("Estimate the yearly maintenance budget for your home. Prices are in AED, excluding VAT.", "قدّر ميزانية الصيانة السنوية لمنزلك. الأسعار بالدرهم وقبل ضريبة القيمة المضافة.")
              : t("Calculate your estimated annual maintenance budget for all your branches across the UAE. Prices are in AED, excluding VAT.", "احسب ميزانية الصيانة السنوية التقديرية لكل فروعك في الإمارات. الأسعار بالدرهم وقبل ضريبة القيمة المضافة.")}</p>
            <div className={`${calc.page} ${calc.embedded}`} dir={lang === "ar" ? "rtl" : "ltr"}>
              <AmcCalculatorBody key={slug} preselect={contract.services} home={!!contract.home} />
            </div>
          </section>
        )}

        <h2 className={c.title}>{t("What can be included", "ما الذي يمكن أن يشمله العقد")}</h2>
        <section className={s.section}>
          <div className={s.grid}>{contract.includes[lang].map((item) => <div key={item} className={s.card}>✓ {item}</div>)}</div>
        </section>

        <h2 className={c.title}>{t("Benefits of an annual contract", "مزايا العقد السنوي")}</h2>
        <section className={s.section}>
          <div className={s.grid}>
            {BENEFITS.map((b, i) => (
              <div key={b.title.en} className={s.card}>
                <h3><span className={c.number}>{i + 1}. </span>{b.title[lang]}</h3>
                <div>{b.text[lang]}</div>
              </div>
            ))}
          </div>
          <p className={c.intro} style={{ marginTop: 14 }}>{t("Priority, emergency support, response times and records depend on your contract level and team availability, as written in your quotation.", "الأولوية ودعم الطوارئ وأزمنة الاستجابة والسجلات تعتمد على مستوى العقد وتوفر الفريق، حسب المكتوب في عرض السعر.")}</p>
        </section>

        {about && about.body[lang] && (
          <section className={s.section}>
            <h2>{about.heading[lang]}</h2>
            <p style={{ whiteSpace: "pre-line" }}>{about.body[lang]}</p>
          </section>
        )}

        <h2 className={c.title}>{t("Frequently asked questions", "الأسئلة الشائعة")}</h2>
        <section className={s.section}>
          <div className={s.faqList}>
            {contractFaq(contract, packages, lang).map((f) => (
              <details key={f.q} className={`${s.card} ${s.faq}`}>
                <summary>{f.q}</summary>
                <div>{f.a}</div>
              </details>
            ))}
          </div>
        </section>

        <h2 className={c.title}>{t("Other maintenance contracts", "عقود صيانة أخرى")}</h2>
        <section className={s.section}>
          <ul className={s.grid}>
            {Object.entries(CONTRACTS).filter(([other]) => other !== slug).map(([other, x]) => (
              <li key={other}><Link href={`/${other}`} className={s.link}>{x.name[lang]}</Link></li>
            ))}
          </ul>
          <p className={s.row} style={{ marginTop: 18 }}>
            <Link href="/annual-home-maintenance-packages" className={s.link}>{t("Home packages", "باقات المنازل")}</Link>
            <Link href="/pricing" className={s.link}>{t("Pricing", "الأسعار")}</Link>
          </p>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
