import React from "react";
import { useI18n } from "../i18n/context";

interface InlineTagProps {
  href: string;
  title: string;
  label: string;
  icon: string;
  variant: string;
}

const InlineTag: React.FC<InlineTagProps> = ({ href, title, label, icon, variant }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className={`link-tag link-tag--${variant}`}
    title={title}
  >
    <span>{label}</span>
    <img src={icon} alt="" className="link-tag-icon" aria-hidden="true" loading="lazy" />
  </a>
);

export const About: React.FC = () => {
  const { t } = useI18n();

  return (
    <section id="about" className="section">
      <h2 className="section-title reveal">{t.about.title}</h2>
      <div id="about-content" className="about-content reveal">
        <p>
          {t.about.p1_pre}
          <InlineTag
            href="https://www.microsoft.com/windows"
            title="Windows"
            label={t.about.p1_win}
            icon="/assets/icons/about/windows.svg"
            variant="windows"
          />
          {t.about.p1_os_sep}
          <InlineTag
            href="https://www.kernel.org/"
            title="Linux"
            label={t.about.p1_linux}
            icon="/assets/icons/about/linux.svg"
            variant="linux"
          />
          {t.about.p1_mid1}
          <InlineTag
            href="https://www.typescriptlang.org/"
            title="TypeScript"
            label={t.about.p1_ts}
            icon="/assets/icons/about/typescript.svg"
            variant="ts"
          />
          {t.about.p1_lang_sep}
          <InlineTag
            href="https://www.python.org/"
            title="Python"
            label={t.about.p1_py}
            icon="/assets/icons/about/python.svg"
            variant="python"
          />
          {t.about.p1_mid2}
          <InlineTag
            href="https://github.com/RolinShmily/pi-kit"
            title="pi-kit on GitHub"
            label={t.about.p1_tool}
            icon="/assets/icons/about/pi-coding-agent.svg"
            variant="agent"
          />
          {t.about.p1_post}
        </p>
        <p>
          {t.about.p2_pre}
          <InlineTag
            href="https://blog.srprolin.com"
            title="SrP-BloG"
            label={t.about.p2_blog}
            icon="/assets/icons/about/srp-blog.png"
            variant="blog"
          />
          {t.about.p2_mid1}
          <InlineTag
            href="https://www.bilibili.com/video/BV1kzwpeaE4h"
            title="Guitar on Bilibili"
            label={t.about.p2_guitar}
            icon="/assets/icons/about/guitar.svg"
            variant="guitar"
          />
          {t.about.p2_mid2}
          <InlineTag
            href="https://www.bilibili.com/video/BV1UMB6BXEYj"
            title="CS2 Highlights on Bilibili"
            label={t.about.p2_cs2}
            icon="/assets/icons/about/cs2.svg"
            variant="cs2"
          />
          {t.about.p2_mid3}
          <InlineTag
            href="https://www.bilibili.com/video/BV14xtAzgEiQ"
            title="Minecraft on Bilibili"
            label={t.about.p2_mc}
            icon="/assets/icons/about/minecraft.svg"
            variant="mc"
          />
          {t.about.p2_post}
        </p>
        <p>
          {t.about.p3}
        </p>
      </div>
    </section>
  );
};
