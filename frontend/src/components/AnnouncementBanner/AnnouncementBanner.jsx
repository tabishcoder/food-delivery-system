import "./AnnouncementBanner.css";

/* eslint-disable react/prop-types -- messages shape from API */
const AnnouncementBanner = ({ messages }) => {
  if (!messages || messages.length === 0) return null;

  return (
    <div className="announcement-wrapper" role="region" aria-label="Announcements">
      {messages.map((item, index) => (
        <div
          key={index}
          className={`announcement-banner ${
            item.type === "blocked"
              ? "announcement-blocked"
              : "announcement-info"
          }`}
          role="status"
        >
          <span className="announcement-icon" aria-hidden="true">
            {item.type === "blocked" ? "!" : "i"}
          </span>
          <span className="announcement-text">{item.message}</span>
        </div>
      ))}
    </div>
  );
};

/* eslint-enable react/prop-types */

export default AnnouncementBanner;
