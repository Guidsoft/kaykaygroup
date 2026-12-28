export const siteUrl = "https://kaykaygroup.in";
export const groupEmail: string | null = null;
export type Vertical = {
  name: string; sector: string; tagline: string; description: string;
  logo: string; href: string; social?: boolean; separateTagline?: boolean;
};
export const verticals: Vertical[] = [
  {name:"Kay Kay Pathways",sector:"Education & career guidance",tagline:"Clarity • Confidence • Career",description:"Through INVIKTUS, help students explore their interests, discover career possibilities and make informed educational decisions.",logo:"inviktus.webp",href:"https://inviktus.in"},
  {name:"Kay Kay Consulting",sector:"Business & digital consulting",tagline:"Guiding You to the Right Path",description:"Business consulting, digital transformation and technology-enabled services for organisations and entrepreneurs.",logo:"consulting.webp",href:"https://kaykayconsulting.in"},
  {name:"Kay Kay Enterprises",sector:"Trading & commerce",tagline:"Connecting Markets. Delivering Value.",description:"Trading and commerce with a focus on customer needs, quality and lasting business relationships.",logo:"enterprises.webp",href:"https://kaykayenterprises.com",separateTagline:true},
  {name:"Kay Kay Blogs",sector:"Digital publishing",tagline:"Explore • Engage • Evolve",description:"Ideas, perspectives and practical insights on business, personal growth, education and the changing world.",logo:"blogs.webp",href:"https://kaykayblogs.com"},
  {name:"Kay Kay Infraas",sector:"Real estate & infrastructure",tagline:"Retreat • Refresh • Reconnect",description:"Real estate initiatives shaped by thoughtful planning, meaningful spaces and long-term value.",logo:"infraas.webp",href:"https://kaykayinfraas.com"},
  {name:"Kay Kay Studios",sector:"Creative & media",tagline:"Imagine. Create. Inspire.",description:"Creative storytelling, design, visual content and media services that bring ideas to life.",logo:"studios.webp",href:"https://kaykaystudios.com",separateTagline:true},
  {name:"Guidsoft Technologies",sector:"Technology & software",tagline:"Building Smarter Future",description:"Software engineering and digital products designed to simplify work, support innovation and help organisations grow.",logo:"guidsoft.webp",href:"https://guidsoft.in"},
  {name:"SriJyothirVaasthu",sector:"Astrology & Vaasthu",tagline:"Astrology | Vaasthu | Numerology | Cosmic Guidance",description:"Traditional astrology, Vaasthu and numerology guidance for people seeking cultural and spiritual perspectives.",logo:"srijyothirvaasthu.webp",href:"https://srijyothirvaasthu.in"},
  {name:"Guru Foundation",sector:"Social impact",tagline:"Redefining Lives",description:"Independent social-impact initiatives supporting education, healthcare assistance and community welfare.",logo:"guru-foundation.webp",href:"https://guru-foundation.org/",social:true}
];
export const products = [
  {name:"Kaynest",role:"Human resources management",description:"Tools for employee management and HR operations.",href:"https://kaynest.in",logo:"kaynest.png"},
  {name:"Kaycraft",role:"Career development",description:"AI-enabled resume building and career tools.",href:"https://kaycraft.in",logo:"kaycraft.png"},
  {name:"Kayleo Studio",role:"Modular business growth platform",description:"Business growth tools for marketing, CRM, customer engagement and workflow automation.",href:"https://kayleo.in",logo:"kayleo-studio-poster.webp",logoCrop:"kayleo-studio"}
];
export const nav = [
  {label:"About",href:"/about/"},
  {label:"Our Entities",href:"/businesses/"},
  {label:"Technology",href:"/technology/"},
  {label:"Social impact",href:"/social-impact/"},
  {label:"Careers",href:"/careers/"},
  {label:"Contact",href:"/contact/"}
];
