export interface NavItem {
  label: string;
  href: string;
}

export interface QuickAction {
  label: string;
  href: string;
  icon: "shield" | "pin" | "alert" | "files";
  text: string;
}

export interface UnionStat {
  value: string;
  label: string;
}

export interface SectorCompany {
  name: string;
  location: string;
  products: string;
  website?: string;
}

export interface Sector {
  slug: string;
  name: string;
  icon: "flask" | "shoe" | "rubber" | "leather" | "layers";
  description: string;
  overview: string;
  activities: string[];
  companies: SectorCompany[];
}

export interface LeadershipSocial {
  facebook?: string;
  x?: string;
  linkedin?: string;
}

export interface LeadershipMember {
  id: string;
  role: string;
  name: string;
  image: string;
  biography: string;
  social: LeadershipSocial;
}

export interface NoticeItem {
  type: string;
  title: string;
  date: string;
}

export type NewsCategory =
  | "All"
  | "Union News"
  | "Press Releases"
  | "Industrial Relations"
  | "Events"
  | "Announcements";

export interface NewsArticle {
  slug: string;
  category: Exclude<NewsCategory, "All">;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  image: string;
  featured: boolean;
  content: string[];
}

export interface Affiliation {
  name: string;
  logo: string;
  url: string;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  titleLines: string[];
  copy: string;
  href: string;
  cta: string;
  photo: string;
  mobile: string;
  position: string;
  mobilePosition: string;
  alt: string;
}

export interface SearchEntry {
  label: string;
  href: string;
  keywords: string;
  content: string;
}

export interface AimObjective {
  number: string;
  title: string;
  copy: string;
}
