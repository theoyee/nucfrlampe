import type {
  Affiliation,
  AimObjective,
  HeroSlide,
  LeadershipMember,
  NavItem,
  NewsArticle,
  NewsCategory,
  NoticeItem,
  QuickAction,
  SearchEntry,
  Sector,
  UnionStat,
} from "@/types/site";

export const unionName =
  "National Union of Chemical, Footwear, Rubber, Leather and Non-Metallic Products Employees";

export const unionShortName = "NUCFRLANMPE";
export const unionMotto = "Peace and Labour Justice";
export const secretariatAddress = {
  lines: [
    "NUCFRLANMPE House, NUCFRLANMPE Close, Off Ijoko Road, Sango Ota,",
    "Ogun State, Nigeria.",
  ],
  state: "Ogun State, Nigeria",
};

export const heroSlides: HeroSlide[] = [
  {
    id: "national-union",
    kicker: "National trade union · Est. 1996",
    titleLines: ["Peace and", "Labour Justice."],
    copy: "One national union for workers in chemical, footwear, rubber, leather and non-metallic products.",
    href: "/about/",
    cta: "About the union",
    photo: "/union-hero.jpg",
    mobile: "/union-hero.jpg",
    position: "center 10%",
    mobilePosition: "center 10%",
    alt: "Workers representing Nigeria's industrial workforce",
  },
  {
    id: "member-services",
    kicker: "Member services",
    titleLines: ["Find support", "for work."],
    copy: "Find your branch, check membership services or learn how to raise a workplace concern.",
    href: "/member-services/",
    cta: "Explore member services",
    photo: "/union-hero2.webp",
    mobile: "/union-hero2.webp",
    position: "65% 25%",
    mobilePosition: "55% 20%",
    alt: "Workers in an industrial workplace",
  },
  {
    id: "our-industries",
    kicker: "Our industries",
    titleLines: ["Five industries.", "One union."],
    copy: "Explore the industries that make up NUCFRLANMPE and find the information you need for your sector.",
    href: "/sectors/",
    cta: "Explore our sectors",
    photo: "/union-hero3.png",
    mobile: "/union-hero3.png",
    position: "center 30%",
    mobilePosition: "center 20%",
    alt: "Workers in manufacturing industries",
  },
  {
    id: "workers-rights",
    kicker: "Workers' rights",
    titleLines: ["Every worker", "deserves respect."],
    copy: "Learn about workers' rights, workplace representation and the importance of fair treatment across our industries.",
    href: "/about/#objectives",
    cta: "Know your rights",
    photo: "/union-hero4.jpg",
    mobile: "/union-hero4.jpg",
    position: "center 65%",
    mobilePosition: "center 18%",
    alt: "Workers in a professional workplace",
  },
  {
    id: "collective-representation",
    kicker: "Collective representation",
    titleLines: ["Stronger", "together."],
    copy: "Collective representation gives workers a stronger voice in shaping fair and respectful workplaces.",
    href: "/about/",
    cta: "Our mission",
    photo: "/union-hero5.jpg",
    mobile: "/union-hero5.jpg",
    position: "center 15%",
    mobilePosition: "center 18%",
    alt: "People standing together in solidarity",
  },
  {
    id: "news-and-updates",
    kicker: "News and updates",
    titleLines: ["The latest", "from the union."],
    copy: "Stay informed about union activities, industry developments, announcements and important updates.",
    href: "/newsroom/",
    cta: "Read our updates",
    photo: "/union-hero6.jpg",
    mobile: "/union-hero6.jpg",
    position: "center 46%",
    mobilePosition: "center 18%",
    alt: "People attending an official meeting",
  },
  {
    id: "leadership-governance",
    kicker: "Leadership and governance",
    titleLines: ["Leadership", "with purpose."],
    copy: "Discover the leadership, structure and institutional responsibilities that guide the union.",
    href: "/leadership/",
    cta: "Meet our leadership",
    photo: "/union-hero7.jpg",
    mobile: "/union-hero7.jpg",
    position: "center 60%",
    mobilePosition: "center 15%",
    alt: "Union leadership and representatives",
  },
  {
    id: "national-solidarity",
    kicker: "National solidarity",
    titleLines: ["One voice.", "Shared progress."],
    copy: "Building solidarity and promoting cooperation among workers across Nigeria's chemical and allied industries.",
    href: "/about/",
    cta: "Discover our union",
    photo: "/union-hero8.jpeg",
    mobile: "/union-hero8.jpeg",
    position: "center 25%",
    mobilePosition: "center top",
    alt: "Workers standing together",
  },
];

export const unionStats: UnionStat[] = [
  { value: "1996", label: "Year formed" },
  { value: "05", label: "Industries represented" },
  { value: "10,000+", label: "Union members" },
  { value: "28", label: "Branches & zones" },
];

export const leadershipMembers: LeadershipMember[] = [
  {
    id: "national-president",
    role: "National President",
    name: "Comrade Bolarinwa Sunday",
    image: "/president.jpeg",
    biography:
      "Leads NUCFRLANMPE's national advocacy for workers' rights, improved welfare, decent employment and stronger industrial relations. Since assuming office in 2024, he has engaged employers and stakeholders on policies affecting workers and the industries they represent.",
    social: {
      facebook: "",
      x: "",
      linkedin: "",
    },
  },
  {
    id: "general-secretary",
    role: "General Secretary",
    name: "Comrade Tunde Olagoke",
    image: "/gen_sec.jpg",
    biography:
      "Serves as the General Secretary of NUCFRLANMPE, supporting the union's national administration and industrial relations activities. He has represented the union in engagements with industry stakeholders, advocating collaboration, productivity and sustainable industrial development.",
    social: {
      facebook: "",
      x: "",
      linkedin: "",
    },
  },
];

export const affiliations: Affiliation[] = [
  {
    name: "Nigeria Labour Congress (NLC)",
    logo: "/nlc_logo.png",
    url: "https://nlcng.org/",
  },
  {
    name: "IndustriALL Global Union",
    logo: "/industriall_logo.jpeg",
    url: "https://www.industriall-union.org/",
  },
];

export const aimsAndObjectives: AimObjective[] = [
  {
    number: "01",
    title: "Protect workers' rights",
    copy: "Promote the protection of workers' legitimate rights, dignity and interests across the industries represented by the union.",
  },
  {
    number: "02",
    title: "Promote workers' welfare",
    copy: "Advance the economic, social and general welfare of members through responsible representation and collective engagement.",
  },
  {
    number: "03",
    title: "Encourage fair labour practices",
    copy: "Promote fairness, equity, respect and justice in employment relationships and workplace practices.",
  },
  {
    number: "04",
    title: "Strengthen collective representation",
    copy: "Provide a collective voice for workers and encourage constructive engagement between employees and employers.",
  },
  {
    number: "05",
    title: "Promote industrial peace",
    copy: "Encourage dialogue, mutual understanding and peaceful resolution of workplace disputes.",
  },
  {
    number: "06",
    title: "Build worker solidarity",
    copy: "Strengthen unity, cooperation and mutual support among workers across the five represented industries.",
  },
  {
    number: "07",
    title: "Encourage capacity development",
    copy: "Support workers' access to relevant education, information, training and opportunities for professional development.",
  },
  {
    number: "08",
    title: "Advance labour cooperation",
    copy: "Maintain constructive relationships with relevant labour organisations and institutions at national and international levels.",
  },
];

export const sectors: Sector[] = [
  {
    slug: "chemical",
    name: "Chemical",
    icon: "flask",
    description:
      "Workers and workplaces across Nigeria's chemical manufacturing and allied products industry.",
    overview:
      "The chemical sector supports manufacturing, agriculture, construction, pharmaceuticals, household products and other industrial activities. It includes the production and processing of industrial chemicals, paints, detergents, resins and chemical raw materials.",
    activities: [
      "Industrial and specialty chemical production",
      "Paints, coatings and resins manufacturing",
      "Soap, detergent and household chemical production",
      "Fertilizer and agricultural chemical production",
      "Industrial gases and chemical raw materials",
    ],
    companies: [
      {
        name: "African Industries Group",
        location: "Lagos, Nigeria",
        products:
          "Sulphuric acid, sodium silicate, aluminium sulphate and industrial gases",
        website: "https://www.africanindustries.com/businesses/chemicals/",
      },
      {
        name: "Chemical and Allied Products Plc (CAP)",
        location: "Ikeja, Lagos",
        products: "Decorative paints, coatings and allied chemical products",
      },
      {
        name: "Integrated Chemical Industries Limited",
        location: "Emene, Enugu",
        products: "Resins and chemicals for the paint industry",
        website: "https://www.intecil.com/about.php",
      },
      {
        name: "BASF West Africa Limited",
        location: "Ilupeju, Lagos",
        products: "Industrial and specialty chemical products",
      },
      {
        name: "Ekwoda Chemicals Nigeria Limited",
        location: "Okota, Lagos",
        products: "Industrial acids, solvents and chemical raw materials",
      },
    ],
  },
  {
    slug: "footwear",
    name: "Footwear",
    icon: "shoe",
    description:
      "The people and workplaces involved in footwear production and related manufacturing activities.",
    overview:
      "The footwear sector covers the design, processing, manufacture and finishing of shoes, sandals, slippers, boots and other footwear products. It involves leather, textiles, EVA, rubber, plastics and other footwear materials.",
    activities: [
      "Industrial and safety footwear production",
      "Leather shoe manufacturing",
      "Sandals, slippers and flip-flops production",
      "Footwear design and finishing",
      "Shoe components and sole manufacturing",
    ],
    companies: [
      {
        name: "APIN Footwear Limited",
        location: "Jogana, Kano",
        products: "EVA slippers, sandals and flip-flops",
        website: "https://www.apin-footwear.com/",
      },
      {
        name: "Yikodeen Footwear Limited",
        location: "Ejigbo, Lagos",
        products:
          "Safety boots, combat boots, formal shoes and industrial footwear",
        website: "https://yikodeen.com/",
      },
      {
        name: "Global Smartfit Nigeria Limited",
        location: "Ojo, Lagos",
        products: "Sneakers, loafers, heels, school shoes and other footwear",
      },
      {
        name: "Alooms Shoe Production",
        location: "Ketu, Lagos",
        products: "Bespoke shoes, slippers and sandals",
      },
      {
        name: "AnselFac Manufacturing Company",
        location: "Magodo, Lagos",
        products: "Sandals and slippers",
      },
    ],
  },
  {
    slug: "rubber",
    name: "Rubber",
    icon: "rubber",
    description:
      "Workers and enterprises involved in natural rubber processing and rubber products manufacturing.",
    overview:
      "The rubber sector encompasses natural rubber cultivation, processing and the manufacture of rubber-based products. Its activities support automotive, construction, healthcare, footwear and other industrial value chains.",
    activities: [
      "Natural rubber cultivation and processing",
      "Rubber sheets and crumb rubber production",
      "Rubber foam and related products",
      "Industrial rubber components",
      "Rubber-based consumer and industrial goods",
    ],
    companies: [
      {
        name: "Enghuat Industries Limited",
        location: "Sapele, Delta State",
        products: "Natural rubber, crumb rubber and rubber wood products",
        website: "https://www.enghuatindustries.com/",
      },
      {
        name: "Okomu Oil Palm Company Plc",
        location: "Edo State",
        products: "Natural rubber and technically specified rubber",
        website: "https://okomunigeria.com/rubber-products/",
      },
      {
        name: "Imoniyame Holdings Limited",
        location: "Nigeria",
        products: "Natural rubber processing, crumb rubber and rubber exports",
        website: "https://imoniyame.com/about/",
      },
      {
        name: "Vitafoam Nigeria Plc",
        location: "Ikeja, Lagos",
        products: "Flexible, reconstituted and rigid foam products",
        website: "https://www.vitafoamng.com/",
      },
      {
        name: "Sacvin (Nigeria) Limited",
        location: "Lagos",
        products: "Rubber products manufacturing",
      },
    ],
  },
  {
    slug: "leather",
    name: "Leather",
    icon: "leather",
    description:
      "The workforce and industrial activities within Nigeria's leather processing and manufacturing industry.",
    overview:
      "The leather sector covers the processing of animal hides and skins into usable leather, alongside the manufacture of leather goods and related products. It supports footwear, fashion, upholstery and other manufacturing industries.",
    activities: [
      "Raw hide and skin processing",
      "Leather tanning and finishing",
      "Leather treatment and dyeing",
      "Leather footwear production",
      "Leather bags, accessories and other goods",
    ],
    companies: [
      {
        name: "Z-Tannery Limited",
        location: "Challawa Industrial Estate, Kano",
        products: "Semi-processed leather, wet blue leather and crust leather",
        website: "https://www.ztannery.net/",
      },
      {
        name: "Akkad Tanning Company Limited",
        location: "Sharada Industrial Estate, Kano",
        products: "Leather tanning and processing",
      },
      {
        name: "Leather Techniques Limited",
        location: "Kumbotso, Kano",
        products:
          "Processed leather, including full-grain, lining and suede leather",
        website: "https://www.leatherworkinggroup.com/",
      },
      {
        name: "Imam Poly Products",
        location: "Sharada, Kano",
        products: "Leather and hide tanning and finishing",
      },
      {
        name: "Captain & Adam Leather Craftsmen",
        location: "Kano",
        products: "Leather craftsmanship and leather goods",
      },
    ],
  },
  {
    slug: "non-metallic-products",
    name: "Non-metallic products",
    icon: "layers",
    description:
      "Workers across Nigeria's cement, glass, ceramics and other non-metallic mineral products industries.",
    overview:
      "The non-metallic products sector includes manufacturing activities that transform mineral-based raw materials into cement, glass, ceramics, tiles and other construction and industrial materials.",
    activities: [
      "Cement and concrete-related manufacturing",
      "Glass production and processing",
      "Ceramic tiles and sanitary ware",
      "Building and construction materials",
      "Industrial mineral processing",
    ],
    companies: [
      {
        name: "Dangote Cement Plc",
        location: "Lagos and multiple production locations",
        products: "Cement and related building materials",
        website: "https://www.dangotecement.com/",
      },
      {
        name: "BUA Cement Plc",
        location: "Lagos and multiple production locations",
        products: "Cement and related products",
        website: "https://www.buacement.com/",
      },
      {
        name: "Lafarge Africa Plc",
        location: "Lagos and multiple production locations",
        products: "Cement and building solutions",
        website: "https://www.lafarge.com.ng/",
      },
      {
        name: "Beta Glass Plc",
        location: "Lagos",
        products: "Glass containers and packaging",
        website: "https://www.betaglass.com/",
      },
      {
        name: "Ardagh Glass Packaging Nigeria Limited",
        location: "Aba, Abia State",
        products: "Glass packaging manufacturing",
      },
      {
        name: "HBM Nigeria Plc",
        location: "Sagamu, Ewekoro, Ashaka and Mfamosing",
        products: "Cement and building materials",
        website: "https://www.hbmngplc.com/",
      },
    ],
  },
];

export const nav: NavItem[] = [
  { label: "About", href: "/about/" },
  { label: "Sectors", href: "/#sectors" },
  { label: "Member services", href: "/member-services/" },
  { label: "Branches & zones", href: "/branches/" },
  { label: "Newsroom", href: "/newsroom/" },
  { label: "Resources", href: "/resources/" },
];

export const actions: QuickAction[] = [
  {
    label: "Verify membership",
    href: "/verify/",
    icon: "shield",
    text: "Check your union membership status.",
  },
  {
    label: "Find my branch",
    href: "/branches/",
    icon: "pin",
    text: "Find local branch and zone contacts.",
  },
  {
    label: "Report a workplace issue",
    href: "/report/",
    icon: "alert",
    text: "Find out how to raise a concern.",
  },
  {
    label: "Circulars & agreements",
    href: "/resources/",
    icon: "files",
    text: "Find official notices and documents.",
  },
];

export const notices: NoticeItem[] = [
  {
    type: "Circular",
    title: "[PLACEHOLDER] Circular title",
    date: "[PLACEHOLDER] Date",
  },
  {
    type: "Notice",
    title: "[PLACEHOLDER] Notice title",
    date: "[PLACEHOLDER] Date",
  },
  {
    type: "Agreement",
    title: "[PLACEHOLDER] Agreement title",
    date: "[PLACEHOLDER] Date",
  },
];

export const newsCategories: NewsCategory[] = [
  "All",
  "Union News",
  "Press Releases",
  "Industrial Relations",
  "Events",
  "Announcements",
];

export const newsArticles: NewsArticle[] = [
  {
    slug: "featured-union-update",
    category: "Union News",
    title: "[PLACEHOLDER] Latest national union development",
    excerpt:
      "[PLACEHOLDER] Add a concise introduction to the latest development, explaining what happened and why it matters to union members.",
    date: "[PUBLICATION DATE]",
    author: "NUCFRLANMPE Secretariat",
    image: "/union-news.webp",
    featured: true,
    content: [
      "[PLACEHOLDER] Introduce the development and provide the relevant background.",
      "[PLACEHOLDER] Explain the union's position, actions and any relevant outcomes.",
      "[PLACEHOLDER] Include verified statements, dates, locations and information for members.",
    ],
  },
  {
    slug: "national-secretariat-announcement",
    category: "Announcements",
    title: "[PLACEHOLDER] Announcement from the National Secretariat",
    excerpt:
      "[PLACEHOLDER] Summary of an official announcement issued by the National Secretariat.",
    date: "[PUBLICATION DATE]",
    author: "NUCFRLANMPE Secretariat",
    image: "/union-news.webp",
    featured: false,
    content: [
      "[PLACEHOLDER] Official announcement details.",
      "[PLACEHOLDER] Further information and instructions for members.",
    ],
  },
  {
    slug: "industrial-relations-update",
    category: "Industrial Relations",
    title: "[PLACEHOLDER] Industrial relations and workers' welfare update",
    excerpt:
      "[PLACEHOLDER] Report on a verified industrial relations development affecting workers.",
    date: "[PUBLICATION DATE]",
    author: "NUCFRLANMPE Secretariat",
    image: "/union-news.webp",
    featured: false,
    content: [
      "[PLACEHOLDER] Background to the industrial relations development.",
      "[PLACEHOLDER] Verified information about the union's involvement.",
    ],
  },
  {
    slug: "union-press-statement",
    category: "Press Releases",
    title: "[PLACEHOLDER] Official union press statement",
    excerpt:
      "[PLACEHOLDER] A short introduction to an official statement released by the union.",
    date: "[PUBLICATION DATE]",
    author: "NUCFRLANMPE Secretariat",
    image: "/union-news.webp",
    featured: false,
    content: [
      "[PLACEHOLDER] Full press statement.",
      "[PLACEHOLDER] Additional verified context.",
    ],
  },
  {
    slug: "union-event-report",
    category: "Events",
    title: "[PLACEHOLDER] Union meeting, conference or event report",
    excerpt:
      "[PLACEHOLDER] A report covering an official union event, its activities and outcomes.",
    date: "[PUBLICATION DATE]",
    author: "NUCFRLANMPE Secretariat",
    image: "/union-news.webp",
    featured: false,
    content: [
      "[PLACEHOLDER] Event overview, location and date.",
      "[PLACEHOLDER] Key discussions and verified outcomes.",
    ],
  },
];

export const searchIndex: SearchEntry[] = [
  {
    label: "Home",
    href: "/",
    keywords: "homepage welcome union NUCFRLANMPE",
    content:
      "National Union of Chemical Footwear Rubber Leather and Non-Metallic Products Employees",
  },
  {
    label: "About the Union",
    href: "/about/",
    keywords: "history background organisation mission",
    content:
      "Founded in 1996 through the merger of unions. Peace and Labour Justice.",
  },
  {
    label: "Leadership",
    href: "/leadership/",
    keywords: "president general secretary executives officials",
    content: "Union leadership and national officers.",
  },
  {
    label: "Newsroom",
    href: "/newsroom/",
    keywords: "news announcements press releases notices",
    content: "Latest union news official statements and announcements.",
  },
  {
    label: "Contact",
    href: "/contact/",
    keywords: "email phone address location enquiries",
    content: "Contact the union secretariat.",
  },
  {
    label: "Chemical Sector",
    href: "/sectors/chemical/",
    keywords: "chemical industry manufacturing factories workers",
    content: "Workers in Nigeria's chemical manufacturing industry.",
  },
  {
    label: "Footwear Sector",
    href: "/sectors/footwear/",
    keywords: "footwear shoes leather manufacturing",
    content: "Footwear production and manufacturing employees.",
  },
  {
    label: "Rubber Sector",
    href: "/sectors/rubber/",
    keywords: "rubber tyres industrial products manufacturing",
    content: "Rubber processing and industrial production.",
  },
  {
    label: "Leather Sector",
    href: "/sectors/leather/",
    keywords: "leather processing tanning products",
    content: "Leather processing and manufacturing employees.",
  },
  {
    label: "Non-Metallic Products Sector",
    href: "/sectors/non-metallic-products/",
    keywords: "cement glass ceramics minerals",
    content: "Non-metallic products and related industries.",
  },
  {
    label: "Member services",
    href: "/member-services/",
    keywords: "join register membership workers services verify",
    content: "Union membership and worker representation.",
  },
  {
    label: "Branches",
    href: "/branches/",
    keywords: "state branches locations offices zones",
    content: "Union branches and their locations.",
  },
  {
    label: "Resources",
    href: "/resources/",
    keywords: "circulars agreements documents notices downloads",
    content: "Official union circulars, notices and agreements.",
  },
];

export const publicRoutePaths: string[] = [
  "/",
  "/about/",
  "/leadership/",
  "/sectors/",
  ...sectors.map((sector) => `/sectors/${sector.slug}/`),
  "/newsroom/",
  "/newsroom/featured/",
  ...newsArticles.map((article) => `/newsroom/${article.slug}/`),
  "/branches/",
  "/resources/",
  "/member-services/",
  "/verify/",
  "/member-login/",
  "/report/",
  "/contact/",
  "/privacy/",
  "/accessibility/",
];
