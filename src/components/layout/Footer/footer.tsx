"use client";

import Link from "next/link";
import styles from "./Footer.module.scss";
import { useTranslation } from "~/context/LanguageContext";

export default function Footer() {
  const { t, locale, getLocalizedHref } = useTranslation();

  return (
    <footer className={styles.footer} suppressHydrationWarning>
      <div className={styles.inner}>

        {/* Contact */}
        <div>
          <p className={styles.blockTitle}>{t("footer.contact")}</p>
          <p className={styles.tagline}>{t("footer.getInTouch")}</p>
          <div className={styles.socials}>
            {/* Instagram */}
            <a
              href="https://www.instagram.com/voyt_art_gallery_?utm_source=qr"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
              aria-label="Instagram"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <circle cx="12" cy="12" r="4.5" />
                <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
              </svg>
            </a>
            {/* Facebook */}
            <a
              href="https://www.facebook.com/share/17NP1yjV29/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.socialLink}
              aria-label="Facebook"
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Email */}
        <div>
          <p className={styles.blockTitle}>Email</p>
          <a
            href="mailto:voytartgallery@gmail.com"
            className={styles.emailLink}
          >
            voytartgallery@gmail.com
          </a>
        </div>

        {/* Quick nav */}
        <div>
          <p className={styles.blockTitle}>{t("footer.navigate")}</p>
          <nav className={styles.quickNav} aria-label="Footer navigation">
            <Link href={getLocalizedHref("/")} className={`${styles.quickLink} ${styles.quickLinkHome}`}>
              {t("nav.home")}
            </Link>
            <Link href={getLocalizedHref("/art")} className={styles.quickLink}>
              {t("nav.art")}
            </Link>
            <Link href={getLocalizedHref("/gallery")} className={styles.quickLink}>
              {t("nav.gallery")}
            </Link>
            <Link href={getLocalizedHref("/shop")} className={styles.quickLink}>
              {t("nav.shop")}
            </Link>
          </nav>
        </div>

      </div>

      {/* Bottom bar */}
      <div className={styles.bottom} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "1rem", alignItems: "center" }}>
        <span>{t("footer.copyright", { year: new Date().getFullYear() })}</span>
        <div style={{ display: "flex", gap: "1.25rem", fontSize: "0.8125rem" }}>
          <Link href={getLocalizedHref("/privacy")} style={{ color: "rgba(255, 255, 255, 0.45)", textDecoration: "none", transition: "color 0.2s" }}>
            {locale === "en" ? "Privacy Policy" : "Політика конфіденційності"}
          </Link>
          <Link href={getLocalizedHref("/terms")} style={{ color: "rgba(255, 255, 255, 0.45)", textDecoration: "none", transition: "color 0.2s" }}>
            {locale === "en" ? "Terms & Conditions" : "Публічна оферта"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
