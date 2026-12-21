import { useState, useEffect } from "react";
import "./CreatorPicks.css";
import creator_1 from "../Assets/creator_1.webp";
import creator_2 from "../Assets/creator_2.webp";
import creator_3 from "../Assets/creator_3.webp";

const STORAGE_KEY = "ww_followed_creators";

const CreatorPicks = () => {
  const [followed, setFollowed] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(followed));
    } catch {
      // Ignore storage errors
    }
  }, [followed]);

  const toggleFollow = (handle) => {
    setFollowed((prev) =>
      prev.includes(handle) ? prev.filter((h) => h !== handle) : [...prev, handle]
    );
  };

  const picks = [
    {
      img: creator_1,
      name: "Ariana Style",
      item: "Street Oversized Jacket",
      bio: "Urban fashion creator known for bold layers and oversized silhouettes.",
      socials: "@ariana.style",
      lookDesc:
        "Ariana pairs oversized jackets with chunky boots for a strong streetwear aesthetic.",
    },
    {
      img: creator_2,
      name: "Mia Luxe",
      item: "Minimal Black Dress",
      bio: "Luxury minimalist influencer focusing on clean silhouettes.",
      socials: "@mialuxe",
      lookDesc:
        "Her signature black dress look is timeless, elegant, and always on-trend.",
    },
    {
      img: creator_3,
      name: "Nova Trends",
      item: "Autumn Knitwear",
      bio: "Seasonal trend expert curating warm, cozy, textured styles.",
      socials: "@nova.trends",
      lookDesc:
        "Nova blends soft-knit sweaters with earthy tones for the perfect autumn vibe.",
    },
  ];

  return (
    <div className="creator-section">
      <h2>Creator / Influencer Picks</h2>
      <hr />

      <div className="creator-grid">
        {picks.map((c) => {
          const isFollowing = followed.includes(c.socials);
          return (
            <div className="creator-card" key={c.socials}>
              <img src={c.img} alt={c.name} loading="lazy" decoding="async" width={300} height={400} />

              <div className="creator-content">
                <h3>{c.name}</h3>
                <p className="creator-item">{c.item}</p>
                <p className="creator-bio">{c.bio}</p>
                <p className="creator-social">{c.socials}</p>
                <p className="creator-desc">{c.lookDesc}</p>

                <button
                  type="button"
                  className="follow-btn"
                  aria-pressed={isFollowing}
                  onClick={() => toggleFollow(c.socials)}
                >
                  {isFollowing ? "Following ✓" : "Follow +"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CreatorPicks;
