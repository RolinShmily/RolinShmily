export type Locale = "en" | "zh";

export type AboutLinkKey =
  | "windows"
  | "linux"
  | "typescript"
  | "python"
  | "piKit"
  | "blog"
  | "guitar"
  | "cs2"
  | "minecraft";

export interface ProjectTranslation {
  title: string;
  description: string;
}

export interface I18nDictionary {
  nav: {
    home: string;
    about: string;
    moments: string;
    gallery: string;
    works: string;
    connect: string;
    blog: string;
    resume: string;
    source: string;
    menu: string;
    close: string;
  };
  hero: {
    terminalUser: string;
    terminalCmd: string;
    terminalOutput: string;
    avatarAlt: string;
    roles: string[];
    quote: string;
    actions: {
      about: string;
      works: string;
      contact: string;
    };
  };
  about: {
    title: string;
    /**
     * Natural running paragraphs. `{{linkKey}}` placeholders are spliced into
     * inline `<a>` links (icon + neutral label) at render time.
     */
    narrative: string[];
    linkLabels: Record<AboutLinkKey, string>;
  };
  moments: {
    title: string;
    subtitle: string;
  };
  gallery: {
    title: string;
    previous: string;
    next: string;
    close: string;
    open: string;
  };
  works: {
    title: string;
    subtitle: string;
    visit: string;
    scrollHint: string;
    projects: Record<string, ProjectTranslation>;
  };
  socials: Record<string, string>;
  wechat: {
    scanHint: string;
  };
  footer: {
    copyright: string;
    source: string;
    signatureLabel: string;
  };
}
