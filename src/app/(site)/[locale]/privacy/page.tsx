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
    ? "Privacy Policy | VoytArt Gallery"
    : "Політика конфіденційності | VoytArt Gallery";
  const description = isEn
    ? "Learn how VoytArt Gallery collects, protects, and processes your personal data."
    : "Дізнайтеся, як VoytArt Gallery збирає, зберігає та захищає ваші персональні дані.";

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${locale}/privacy`,
      languages: {
        "en-US": `${siteUrl}/en/privacy`,
        "uk-UA": `${siteUrl}/uk/privacy`,
      },
    },
  };
}

export const revalidate = 86400; // 24 hours ISR

export default async function PrivacyPage({ params }: Props) {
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
            {isEn ? "Privacy Policy" : "Політика конфіденційності"}
          </h1>
          <p className={styles.updatedAt}>
            {isEn ? "Last updated: October 2026" : "Останнє оновлення: Жовтень 2026"}
          </p>
        </header>

        <div className={styles.content}>
          {isEn ? (
            <>
              <section>
                <h2>1. General Provisions</h2>
                <p>
                  This Privacy Policy defines the procedure for collecting, storing, protecting, and processing personal data of users of the website <strong>voytart.com</strong> (hereinafter referred to as the &quot;Website&quot;), operated by VoytArt Gallery.
                </p>
                <p>
                  By using the Website, placing orders in the store, or submitting inquiry requests for original artworks, you accept this Privacy Policy and agree to the processing of your personal data.
                </p>
              </section>

              <section>
                <h2>2. What Data We Collect</h2>
                <p>We only collect data necessary to fulfill your orders and process artwork inquiries:</p>
                <ul>
                  <li><strong>Order Data:</strong> Full name, contact phone number, email address, delivery city, Nova Poshta branch or shipping address, and optional customer comments.</li>
                  <li><strong>Artwork Inquiries:</strong> Full name, contact information (phone, Telegram handle, WhatsApp, or email), preferred contact method, and custom inquiry notes.</li>
                  <li><strong>Technical &amp; Analytics Data:</strong> Anonymous access metrics, device type, browser, country, and anonymized hash for unique visit counters. We do not store full IP addresses in visitor tracking.</li>
                </ul>
              </section>

              <section>
                <h2>3. Purposes of Data Processing</h2>
                <p>Your personal information is used exclusively for:</p>
                <ul>
                  <li>Processing and delivering shop orders (prints, editions, merchandise).</li>
                  <li>Direct communication with you regarding bespoke painting inquiries.</li>
                  <li>Sending automated transactional email notifications (order confirmations, dispatch status).</li>
                  <li>Ensuring technical stability, fraud protection, and bot defense on checkout forms.</li>
                </ul>
              </section>

              <section>
                <h2>4. Data Retention &amp; Security</h2>
                <div className={styles.highlightBox}>
                  We implement strong industry-standard security measures, including HTTPS encryption, parameterized database queries, CSRF and rate-limiting controls, and secure HMAC authorization tokens.
                </div>
                <p>
                  Personal data is retained only for as long as necessary to fulfill contractual obligations, provide customer support, and meet legal accounting requirements. We never sell or transfer your personal data to third parties for advertising purposes.
                </p>
              </section>

              <section>
                <h2>5. Third-Party Services</h2>
                <p>To deliver our services, we may interact with trusted technical processors:</p>
                <ul>
                  <li><strong>Delivery Services:</strong> Nova Poshta (or international postal operators) to ship your artworks.</li>
                  <li><strong>Transactional Email:</strong> Resend Inc. for secure order confirmation dispatches.</li>
                  <li><strong>Media Hosting:</strong> Cloudinary for high-performance visual asset delivery.</li>
                </ul>
              </section>

              <section>
                <h2>6. Your Rights</h2>
                <p>
                  Under applicable data protection legislation (including GDPR principles), you have the right to access, rectify, or request deletion of your personal data, as well as revoke consent to future communication.
                </p>
                <p>
                  To exercise your rights or ask questions regarding this policy, please reach us at:{" "}
                  <a href="mailto:voytartgallery@gmail.com">voytartgallery@gmail.com</a>.
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2>1. Загальні положення</h2>
                <p>
                  Ця Політика конфіденційності встановлює порядок збирання, збереження, захисту та обробки персональних даних користувачів сайту <strong>voytart.com</strong> (далі — «Сайт»), власником якого є VoytArt Gallery.
                </p>
                <p>
                  Користуючись Сайтом, оформлюючи замовлення в арт-магазині або надсилаючи запит на придбання картин, ви погоджуєтесь із цією Політикою та надаєте згоду на обробку наданих персональних даних.
                </p>
              </section>

              <section>
                <h2>2. Які дані ми збираємо</h2>
                <p>Ми збираємо лише ті дані, які є критично необхідними для виконання замовлення та зворотного зв&apos;язку:</p>
                <ul>
                  <li><strong>Дані замовлення в магазині:</strong> Прізвище та ім&apos;я, номер контактного телефону, email-адреса, місто доставки, номер відділення або поштомату Нової Пошти (або адреса доставки) та коментарі до замовлення.</li>
                  <li><strong>Дані запитів на картини:</strong> Ім&apos;я, контактні дані (телефон, нік у Telegram, WhatsApp або email), бажаний спосіб зв&apos;язку та повідомлення.</li>
                  <li><strong>Технічні та аналітичні дані:</strong> Анонімізовані дані про пристрій, браузер, країну перегляду та щоденний хеш для підрахунку унікальних відвідувань. Ми не зберігаємо повні IP-адреси відвідувачів.</li>
                </ul>
              </section>

              <section>
                <h2>3. Мета обробки персональних даних</h2>
                <p>Отримані дані використовуються виключно для таких цілей:</p>
                <ul>
                  <li>Оформлення, комплектація та доставка ваших замовлень (арт-принти, одяг, мерч).</li>
                  <li>Зв&apos;язок з вами для узгодження деталей покупки та доставки оригінальних картин.</li>
                  <li>Надсилання службових email-повідомлень (підтвердження замовлення, накладна, статус відправки).</li>
                  <li>Запобігання шахрайству, захист від спам-ботів та безпека платформи.</li>
                </ul>
              </section>

              <section>
                <h2>4. Захист та зберігання даних</h2>
                <div className={styles.highlightBox}>
                  Ми застосовуємо сучасні стандарти безпеки: HTTPS-шифрування, захист від CSRF/DoS атак, параметризовані SQL-запити та криптографічні токени доступу.
                </div>
                <p>
                  Персональні дані зберігаються протягом часу, необхідного для виконання зобов&apos;язань перед клієнтом та податкових вимог. Ми ніколи не передаємо і не продаємо ваші контактні дані третім особам для реклами чи спаму.
                </p>
              </section>

              <section>
                <h2>5. Передача даних партнерам</h2>
                <p>Для виконання замовлення дані можуть передаватися виключно надійним сервісам:</p>
                <ul>
                  <li><strong>Логістичні партнери:</strong> Нова Пошта (або оператори міжнародної пошти) для фізичної доставки робіт.</li>
                  <li><strong>Поштові сервіси:</strong> Resend для захищеного надсилання листів-підтверджень.</li>
                  <li><strong>Хмарна оптимізація:</strong> Cloudinary для швидкого відображення фотографій робіт.</li>
                </ul>
              </section>

              <section>
                <h2>6. Права користувача</h2>
                <p>
                  Відповідно до Закону України «Про захист персональних даних» та європейського регламенту GDPR, ви маєте право на доступ до своїх даних, їх уточнення, оновлення або повне видалення з нашої бази.
                </p>
                <p>
                  З будь-яких питань щодо захисту та видалення персональних даних звертайтесь до нас за адресою:{" "}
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
