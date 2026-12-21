import React from "react";
import { FaGithub, FaLinkedin, FaUser } from "react-icons/fa";
import "../Pages/CSS/About.css";
import aboutImg from "../Components/Assets/about.webp";
import SEO from "../Components/SEO/SEO";
import { PAGE_SEO } from "../config/seoConfig";
import { TEAM_MEMBERS } from "../data/teamMembers";

const TeamMemberCard = ({ member }) => {
  const hasPhoto = Boolean(member.photo);
  const hasLinks = Boolean(member.github || member.linkedin);

  return (
    <article className="team-card" aria-labelledby={`team-member-${member.id}`}>
      <div className="team-card-media">
        {hasPhoto ? (
          <img
            src={member.photo}
            alt={member.photoAlt || `${member.name} portrait`}
            className="team-card-photo"
            style={{
              objectPosition: member.photoPosition || "center top",
              ...(member.photoStyle || {}),
            }}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div
            className="team-card-placeholder"
            role="img"
            aria-label={member.photoAlt || `Neutral avatar placeholder for ${member.name}`}
          >
            <FaUser aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="team-card-body">
        <h3 id={`team-member-${member.id}`} className="team-card-name">
          {member.name}
        </h3>

        <p className="team-card-role">
          {member.role ? member.role : "Team Member"}
        </p>

        <p className={`team-card-bio ${member.bio ? "" : "team-card-bio-pending"}`}>
          {member.bio
            ? member.bio
            : "Profile biography pending confirmation."}
        </p>

        {Array.isArray(member.highlights) && member.highlights.length > 0 && (
          <ul className="team-card-highlights" aria-label={`Focus areas for ${member.name}`}>
            {member.highlights.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}

        {hasLinks && (
          <div className="team-card-links" aria-label={`Social links for ${member.name}`}>
            {member.github && (
              <a
                href={member.github}
                target="_blank"
                rel="noopener noreferrer"
                className="team-social-link"
                aria-label={`${member.name} on GitHub`}
              >
                <FaGithub aria-hidden="true" />
                <span>GitHub</span>
              </a>
            )}
            {member.linkedin && (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="team-social-link"
                aria-label={`${member.name} on LinkedIn`}
              >
                <FaLinkedin aria-hidden="true" />
                <span>LinkedIn</span>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

const About = () => {
  return (
    <main className="about-container">
      <SEO
        title={PAGE_SEO.about.title}
        description={PAGE_SEO.about.description}
        canonical={PAGE_SEO.about.canonical}
      />

      <section className="about-content" aria-labelledby="about-heading">
        <div className="image-container">
          <img
            src={aboutImg}
            alt="Wink & Wear fashion collection editorial"
            className="about-image"
            decoding="async"
          />
        </div>

        <div className="about-text">
          <h1 id="about-heading">
            Welcome to Wink &amp; Wear—where fashion meets individuality!
          </h1>

          <p>
            At Wink &amp; Wear, we believe that clothing is more than just
            fabric—it&apos;s a statement, a mood, and an extension of your unique
            personality. Our carefully curated collection blends bold designs,
            timeless elegance, and playful creativity to help you stand out in
            every crowd.
          </p>

          <p>
            From effortlessly chic everyday wear to head-turning statement
            pieces, each item in our collection is handpicked to inspire
            confidence and self-expression. Whether you&apos;re dressing up for
            a special occasion or keeping it cool for a casual day out, Wink
            &amp; Wear has something to match your vibe.
          </p>

          <div className="about-highlights">
            <h2>Why Choose Us?</h2>
            <ul>
              <li>
                <strong>Unique Designs</strong> – No mass-market repeats here!
                Our pieces are as distinctive as you are.
              </li>
              <li>
                <strong>Quality &amp; Comfort</strong> – Fashion shouldn&apos;t
                compromise comfort—our fabrics feel as good as they look.
              </li>
              <li>
                <strong>Affordable Luxury</strong> – Style shouldn&apos;t break
                the bank. We offer premium looks at accessible prices.
              </li>
            </ul>
          </div>

          <p>
            At Wink &amp; Wear, we&apos;re not just selling clothes—we&apos;re
            celebrating individuality. So go ahead, wink at the world and wear
            your confidence!
          </p>

          <p className="about-signoff">
            Stay Bold. Stay You.
            <br />
            <strong>— Wink &amp; Wear</strong>
          </p>
        </div>
      </section>

      <section className="team-section" aria-labelledby="team-heading">
        <div className="team-section-header">
          <span className="team-section-eyebrow">OUR TEAM</span>
          <h2 id="team-heading">Meet the Minds Behind Wink &amp; Wear</h2>
          <p className="team-section-subtitle">
            At Wink &amp; Wear, we&apos;re more than just a brand—we&apos;re a
            dedicated team focused on redefining online fashion through thoughtful
            design and reliable technology.
          </p>
        </div>

        <div className="team-grid">
          {TEAM_MEMBERS.map((member) => (
            <TeamMemberCard key={member.id} member={member} />
          ))}
        </div>
      </section>
    </main>
  );
};

export default About;
