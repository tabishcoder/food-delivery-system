import React, { useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import "./GiveFeedback.css";

const GiveFeedback = () => {
  const { token, backendUrl } = useSelector((state) => state.auth);

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false); // hide form after success
  const [error, setError] = useState("");

  const handleStarKey = (e, star) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setRating(star);
    } else if (e.key === "ArrowLeft" && star > 1) {
      setRating((r) => Math.max(1, r - 1));
    } else if (e.key === "ArrowRight" && star < 5) {
      setRating((r) => Math.min(5, r + 1));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!comment.trim() || rating === 0) {
      setError("Please select a rating and write your feedback.");
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${backendUrl}/api/reviews`,
        { rating, comment },
        { headers: { token } },
      );

      // show success animation and hide the form (until page refresh)
      setSubmitted(true);
      setLoading(false);
      // do not persist submitted state anywhere — refresh resets it
    } catch (err) {
      console.error("Feedback submission failed", err);
      setError(
        err?.response?.data?.message || "Failed to submit feedback. Try again.",
      );
      setLoading(false);
    }
  };

  // If submitted, show success animation / message only
  if (submitted) {
    return (
      <section
        className="feedback-section feedback-submitted"
        aria-live="polite"
      >
        <div className="success-panel">
          <div className="success-animation" aria-hidden>
            <svg className="checkmark" viewBox="0 0 52 52">
              <circle
                className="checkmark-circle"
                cx="26"
                cy="26"
                r="25"
                fill="none"
              />
              <path
                className="checkmark-check"
                fill="none"
                d="M14 27 l8 8 16-18"
              />
            </svg>

            <div className="confetti">
              {/* simple confetti shapes (pure CSS animated) */}
              {Array.from({ length: 12 }).map((_, i) => (
                <span key={i} className={`c c${i + 1}`} />
              ))}
            </div>
          </div>

          <h3>Thank you —Your feedback matters!</h3>
          <p className="small-muted">
            ⭐ We read every feedback carefully to improve meals for hostel
            students.
          </p>
        </div>
      </section>
    );
  }

  // Normal (unsubmitted) form
  return (
    <section className="feedback-section">
      <div className="feedback-card">
        <h2 className="feedback-title">📝 Give Your Feedback</h2>

        <form onSubmit={handleSubmit} className="feedback-form" noValidate>
          <div className="rating-row">
            <div className="star-rating" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((star) => {
                const isActive = star <= (hover || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn ${isActive ? "on" : "off"}`}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHover(star)}
                    onMouseLeave={() => setHover(0)}
                    onKeyDown={(e) => handleStarKey(e, star)}
                    aria-checked={rating === star}
                    aria-label={`${star} star`}
                  >
                    <span className="star">★</span>
                  </button>
                );
              })}
            </div>

            <div className="rating-label">
              {rating === 0 ? (
                <span>Choose rating</span>
              ) : (
                <span>{rating} / 5</span>
              )}
            </div>
          </div>

          <textarea
            className="feedback-textarea"
            placeholder="Tell us what you liked or what we can improve..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows="4"
            aria-label="Feedback comment"
          />

          {error && (
            <p className="error-msg" role="alert">
              {error}
            </p>
          )}

          <div className="actions-row">
            <button
              type="submit"
              className="submit-btn"
              disabled={loading || rating === 0 || !comment.trim()}
              aria-disabled={loading || rating === 0 || !comment.trim()}
            >
              {loading ? (
                <span className="spinner" aria-hidden />
              ) : (
                "Submit Feedback"
              )}
            </button>

            <button
              type="button"
              className="clear-btn"
              onClick={() => {
                setRating(0);
                setHover(0);
                setComment("");
                setError("");
              }}
            >
              Clear
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default GiveFeedback;
