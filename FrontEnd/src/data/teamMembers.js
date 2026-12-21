/**
 * Centralized Team Profiles for the Wink & Wear About Us page.
 *
 * NOTE:
 * - Exactly three profiles are maintained here (do not merge the two
 *   distinct Priyanshu Singh profiles).
 * - Profile fields marked `isConfirmed: false` or left blank (`""` / `null`)
 *   are intentionally unpopulated until confirmed and supplied.
 */

export const TEAM_MEMBERS = [
  {
    id: "priyanshu-singh-lead",
    name: "Priyanshu Singh",
    role: "Lead Developer / Visionary",
    bio: "A coding wizard with a passion for seamless user experiences, Priyanshu didn’t just build Wink & Wear’s e-commerce platform from scratch—he envisioned its very foundation. As our Lead Developer, his technical mastery brought the brand’s identity to life, crafting a website as stylish as our clothes. From smooth browsing to secure payments, every pixel and function reflects his relentless pursuit of innovation, ensuring Wink & Wear isn’t just a platform, but an experience.",
    photo: null,
    photoAlt: "Priyanshu Singh, Lead Developer and Visionary at Wink & Wear",
    initials: "PS",
    github: "https://github.com/PriyanshuSingh10114",
    linkedin: "",
    isConfirmed: true,
  },
  {
    id: "priyanshu-singh-frontend",
    name: "Priyanshu Singh",
    // Note: Repository README and earlier About.jsx previously spelled this
    // individual's first name as "Priyansh" (GitHub: priyanshsingh11).
    // Preserved as a distinct individual profile alongside the Lead Developer.
    role: "Frontend Developer / Logic Analyzer",
    bio: "A visionary tech innovator who spearheaded the AI-powered transformation of Wink & Wear’s e-commerce platform. Leveraging cutting-edge AI tools and deep full-stack expertise, his meticulous approach eliminated critical bugs, optimized performance, and crafted a dynamic, secure shopping experience as sleek as Wink & Wear’s fashion.",
    photo: null,
    photoAlt: "Priyanshu Singh, Frontend Developer and Logic Analyzer at Wink & Wear",
    initials: "PS",
    github: "https://github.com/priyanshsingh11",
    linkedin: "",
    isConfirmed: true,
  },
  {
    id: "rajat-ranjan-mishra",
    name: "Rajat Ranjan Mishra",
    // Keep role, bio, photo, and LinkedIn blank until officially confirmed.
    // Candidate forward-looking focus areas (do not attribute historical SEO metrics):
    // market research, customer acquisition, SEO strategy, competitor analysis,
    // marketing campaigns, and business development.
    role: "",
    bio: "",
    photo: null,
    photoAlt: "Placeholder portrait for Rajat Ranjan Mishra",
    initials: "RM",
    github: "",
    linkedin: "",
    isConfirmed: false,
  },
];
