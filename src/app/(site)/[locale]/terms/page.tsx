import { type Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { siteUrl } from "~/lib/site-url";
import styles from "../legal.module.scss";

type Props = {
  params: Promise<{ locale?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale = "uk" } = await params;
  const isEn = locale === "en";

  const title = isEn
    ? "Terms of Service & Public Offer | VoytArt Gallery"
    : "Публічна оферта та Умови замовлення | VoytArt Gallery";
  const description = isEn
    ? "Terms of sale, shipping, payment methods, and return policy at VoytArt Gallery."
    : "Умови продажу, оплати, доставки Новою Поштою та повернення товарів у галереї VoytArt.";

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}/terms`,
      languages: {
        "en-US": `${siteUrl}/en/terms`,
        "uk-UA": `${siteUrl}/uk/terms`,
      },
    },
  };
}

export const revalidate = 86400; // 24 hours ISR

export default async function TermsPage({ params }: Props) {
  const { locale = "uk" } = await params;
  const isEn = locale === "en";

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        <Link href={`/${locale}`} className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>{isEn ? "Back to Home" : "На головну"}</span>
        </Link>

        <header className={styles.header}>
          <span className={styles.badge}>VoytArt Legal</span>
          <h1 className={styles.title}>
            {isEn ? "Terms of Service & Public Offer" : "Публічна оферта та Умови"}
          </h1>
          <p className={styles.updatedAt}>
            {isEn ? "Last updated: October 2026" : "Останнє оновлення: Жовтень 2026"}
          </p>
        </header>

        <div className={styles.content}>
          {isEn ? (
            <>
              <section>
                <h2>1. General Terms</h2>
                <p>
                  This agreement represents a public offer by <strong>VoytArt Gallery</strong> (hereinafter &quot;Seller&quot;) to any capable natural or legal person (hereinafter &quot;Buyer&quot;) to purchase artworks, limited edition prints, apparel, and design merchandise via the website <strong>voytart.com</strong>.
                </p>
                <p>
                  By clicking &quot;Place Order&quot; or submitting an artwork inquiry, the Buyer completely and unconditionally agrees to all the terms stated in this agreement.
                </p>
              </section>

              <section>
                <h2>2. Artwork &amp; Store Editions</h2>
                <p>
                  Items available in the store (prints, framed editions, apparel) are produced in strictly limited runs. Due to individual screen color calibrations, the real shade and texture of materials may slightly vary from photographs.
                </p>
                <p>
                  Original paintings displayed in the Gallery are unique one-of-a-kind art pieces. Purchase requests for paintings are processed individually through personal consultations.
                </p>
              </section>

              <section>
                <h2>3. Pricing &amp; Payment Methods</h2>
                <ul>
                  <li>All prices on the Website are indicated in Euros (€) and are valid at the moment of order placement.</li>
                  <li><strong>Cash on Delivery (Nova Poshta):</strong> Available for shipments within Ukraine. The Buyer pays upon inspecting the parcel at the post branch.</li>
                  <li><strong>Direct Bank Transfer / Card:</strong> Available for international art collectors and bespoke commissions upon invoice issuance.</li>
                </ul>
              </section>

              <section>
                <h2>4. Shipping &amp; Packaging</h2>
                <div className={styles.highlightBox}>
                  Art security is our highest priority. All artworks and editions are securely packaged in multi-layer shockproof boxes or reinforced wooden crates.
                </div>
                <ul>
                  <li><strong>Within Ukraine:</strong> Delivered via Nova Poshta to your chosen branch, automated parcel locker, or doorstep within 2–5 business days.</li>
                  <li><strong>Worldwide Shipping:</strong> Shipped with tracking code via air freight (Nova Global, DHL, UPS) within 7–21 business days, subject to destination customs regulations.</li>
                </ul>
              </section>

              <section>
                <h2>5. Returns &amp; Warranty Policy</h2>
                <p>
                  In accordance with consumer protection regulations, standard store products (apparel, non-customized editions) can be returned within <strong>14 calendar days</strong> from the date of receipt, provided the item has not been used, retains its original condition, packaging, certificates, and seals.
                </p>
                <p>
                  Original commissioned paintings or custom-sized framed editions crafted on personal order cannot be returned, except in cases of shipping carrier damage verified during receipt.
                </p>
                <p>
                  To request a return or report damaged delivery, please email us with photos at:{" "}
                  <a href="mailto:voytartgallery@gmail.com">voytartgallery@gmail.com</a>.
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2>1. Загальні положення (Публічна оферта)</h2>
                <p>
                  Цей документ є офіційною публічною офертою <strong>VoytArt Gallery</strong> (далі — «Продавець») щодо продажу творів сучасного мистецтва, лімітованих арт-принтів, авторського одягу та колекційних предметів на сайті <strong>voytart.com</strong>.
                </p>
                <p>
                  Натискання кнопки «Оформити замовлення» в кошику або надсилання форми запиту на картину є повним і беззастережним акцептом цієї Публічної оферти.
                </p>
              </section>

              <section>
                <h2>2. Предмет оферти та продукція</h2>
                <p>
                  Усі вироби в арт-магазині (принти, одяг, рами) виготовляються лімітованими тиражами з використанням преміальних пігментів та матеріалів. Через особливості передачі кольору на екранах різних пристроїв реальні відтінки робіт можуть незначно відрізнятися від фотографій.
                </p>
                <p>
                  Оригінальні картини художників у галереї є унікальними авторськими роботами. Усі запити щодо придбання оригіналів узгоджуються індивідуально з менеджером галереї.
                </p>
              </section>

              <section>
                <h2>3. Ціни та способи оплати</h2>
                <ul>
                  <li>Усі ціни на Сайті вказані в євро (€) і є дійсними на момент оформлення замовлення.</li>
                  <li><strong>Післяплата (наложений платіж Нової Пошти):</strong> Оплата здійснюється готівкою або банківською карткою після огляду посилки у відділенні Нової Пошти.</li>
                  <li><strong>Банківський переказ / Онлайн-оплата:</strong> Для замовлень за межі України або резервування картин надаються банківські реквізити для оплати за інвойсом.</li>
                </ul>
              </section>

              <section>
                <h2>4. Доставка та пакування</h2>
                <div className={styles.highlightBox}>
                  Безпека робіт під час транспортування — наш пріоритет. Кожна робота пакується в багатошарову захисну плівку, протиударні кутики та щільний тубус чи картонний бокс.
                </div>
                <ul>
                  <li><strong>Доставка по Україні:</strong> Здійснюється оператором «Нова Пошта» у відділення, поштомат або за адресою кур&apos;єром протягом 2–5 робочих днів. Вартість доставки сплачується одержувачем за тарифами перевізника.</li>
                  <li><strong>Міжнародна доставка:</strong> Здійснюється авіапоштою (Nova Post Global, DHL, UPS) з наданням міжнародного трек-номера для відстеження.</li>
                </ul>
              </section>

              <section>
                <h2>5. Умови повернення та обміну</h2>
                <p>
                  Відповідно до Закону України «Про захист прав споживачів», покупець має право повернути або обміняти стандартний товар з магазину (мерч, одяг) належної якості протягом <strong>14 днів</strong> з моменту отримання, якщо товар не був у вжитку, зберіг товарний вигляд, ярлики та оригінальне пакування.
                </p>
                <p>
                  Оригінальні художні полотна та авторські роботи, виготовлені або оформлені за індивідуальним замовленням, не підлягають поверненню (за винятком випадків пошкодження під час доставки, зафіксованих актом перевізника).
                </p>
                <p>
                  З питань повернення або пошкоджених посилок звертайтесь до нас на пошту:{" "}
                  <a href="mailto:voytartgallery@gmail.com">voytartgallery@gmail.com</a>.
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
