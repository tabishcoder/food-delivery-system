import React from "react";
import "./AnnouncementBanner.css";

const AnnouncementBanner = ({ messages }) => {
  if (!messages || messages.length === 0) return null;

  return (
    <div className="announcement-wrapper">
      {messages.map((item, index) => (
        <div
          key={index}
          className={`announcement-banner ${
            item.type === "blocked"
              ? "announcement-blocked"
              : "announcement-info"
          }`}
        >
          {item.message}
        </div>
      ))}
    </div>
  );
};

export default AnnouncementBanner;
