import priyanshuPhoto from "../Components/Assets/priyanshu.jpeg";
import priyanshPhoto from "../Components/Assets/priyansh.jpeg";
import rajatPhoto from "../Components/Assets/rajat.jpeg";

/**
 * Centralized Team Profiles for the Wink & Wear About Us page.
 *
 * NOTE:
 * - Exactly three profiles are maintained here.
 * - Both existing profiles (Priyanshu Singh and Priyansh Singh) are preserved
 *   verbatim as originally published.
 * - Rajat Ranjan Mishra's LinkedIn URL remains blank until supplied.
 */

export const TEAM_MEMBERS = [
  {
    id: "priyanshu-singh",
    name: "Priyanshu Singh",
    role: "Lead Developer/Visionary",
    bio: "A coding wizard with a passion for seamless user experiences, Priyanshu didn’t just build Wink & Wear’s e-commerce platform from scratch—he envisioned its very foundation. As our Lead Developer, his technical mastery brought the brand’s identity to life, crafting a website as stylish as our clothes. From smooth browsing to secure payments, every pixel and function reflects his relentless pursuit of innovation, ensuring Wink & Wear isn’t just a platform, but an experience.",
    photo: priyanshuPhoto,
    photoPosition: "center 65%",
    photoAlt: "Priyanshu Singh, Lead Developer/Visionary at Wink & Wear",
    initials: "PS",
    github: "https://github.com/PriyanshuSingh10114",
    linkedin: "",
    isConfirmed: true,
  },
  {
    id: "priyansh-singh",
    name: "Priyansh Singh",
    role: "Frontend Developer/Logic Analyzer",
    bio: "A visionary tech innovator, Priyansh spearheaded the complete AI-powered transformation of Wink & Wear’s e-commerce platform. Leveraging cutting-edge AI tools and his deep full-stack expertise His meticulous approach eliminated critical bugs, optimized performance, and crafted a dynamic, secure shopping experience as sleek as Wink & Wear’s fashion.",
    photo: priyanshPhoto,
    photoPosition: "center 20%",
    photoAlt: "Priyansh Singh, Frontend Developer/Logic Analyzer at Wink & Wear",
    initials: "PS",
    github: "https://github.com/priyanshsingh11",
    linkedin: "",
    isConfirmed: true,
  },
  {
    id: "rajat-ranjan-mishra",
    name: "Rajat Ranjan Mishra",
    role: "Growth & Go-to-Market Associate",
    bio: "Focused on market research, customer acquisition, SEO strategy, competitor analysis, marketing campaigns, and business development for Wink & Wear’s next phase of growth. Combines commercial focus with hands-on technical curiosity across JavaScript, TypeScript, Python, and notebook-based data work reflected in his public GitHub projects.",
    highlights: [
      "Market Research & Competitor Analysis",
      "SEO Strategy & Customer Acquisition",
      "Campaigns & Business Development",
      "JavaScript · TypeScript · Python",
    ],
    photo: rajatPhoto,
    photoPosition: "48% 44%",
    photoStyle: {
      transform: "scale(2.85)",
      transformOrigin: "48% 41%",
    },
    photoAlt: "Rajat Ranjan Mishra, Growth & Go-to-Market Associate at Wink & Wear",
    initials: "RM",
    github: "https://github.com/rajat1818",
    linkedin: "",
    isConfirmed: true,
  },
];
