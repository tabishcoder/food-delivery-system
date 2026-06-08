import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./AdminReviews.css";

const AdminReviews = ({ url }) => {
  const { token } = useContext(StoreContext);

  const [reviews, setReviews] = useState([]);

  const [analytics, setAnalytics] = useState({
    totalReviews: 0,
    averageRating: 0,
    ratingBreakdown: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [userIdFilter, setUserIdFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  /* ---------------- FETCH ALL REVIEWS ---------------- */

  const fetchReviews = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axios.get(`${url}/api/reviews/all`, {
        headers: { token },
      });
      console.log(res)
      setReviews(res?.data?.reviews || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load reviews");
      setReviews([]);
      toast.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- FETCH ANALYTICS ---------------- */

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get(`${url}/api/reviews/analytics`, {
        headers: { token },
      });
      console.log(res)
      setAnalytics({
        totalReviews: res?.data?.totalReviews || 0,
        averageRating: res?.data?.averageRating || 0,
        ratingBreakdown: res?.data?.ratingBreakdown || [],
      });
    } catch (err) {
      console.error(err);
      toast.error("Failed to load analytics");
    }
  };

  /* ---------------- FILTER BY USER ---------------- */

  const filterByUser = async () => {
    if (!userIdFilter.trim()) {
      toast.info("Enter User ID");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.get(
        `${url}/api/reviews/user/${userIdFilter}`,
        { headers: { token } },
      );

      setReviews(res?.data?.reviews || []);
    } catch (err) {
      console.error(err);
      toast.error("User reviews not found");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- FILTER BY DATE ---------------- */

  const filterByDate = async () => {
    if (!startDate || !endDate) {
      toast.info("Select start and end date");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.get(
        `${url}/api/reviews/date?startDate=${startDate}&endDate=${endDate}`,
        { headers: { token } },
      );

      setReviews(res?.data?.reviews || []);
    } catch (err) {
      console.error(err);
      toast.error("Date filter failed");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- RESET ---------------- */

  const resetFilters = () => {
    setUserIdFilter("");
    setStartDate("");
    setEndDate("");
    fetchReviews();
  };

  /* ---------------- LOAD DATA ---------------- */

  useEffect(() => {
    fetchReviews();
    fetchAnalytics();
  }, []);

  /* ---------------- SAFE ANALYTICS ---------------- */

  const breakdown = analytics?.ratingBreakdown || [];

  const getRatingCount = (star) =>
    breakdown.find((r) => r._id === star)?.count || 0;

  /* ---------------- UI STATES ---------------- */

  if (loading) {
    return (
      <div className="admin-reviews add flex-col">
        <h2>Customer Feedback</h2>
        <p>Loading reviews...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-reviews add flex-col">
        <h2>Customer Feedback</h2>
        <p className="error-msg">{error}</p>
        <button onClick={fetchReviews}>Retry</button>
      </div>
    );
  }

  return (
    <div className="admin-reviews add flex-col">
      <h2>Customer Feedback</h2>

      {/* ----------- ANALYTICS ----------- */}

      <div className="review-analytics">
        <div className="card">
          <h3>Total Reviews</h3>
          <p>{analytics.totalReviews}</p>
        </div>

        <div className="card">
          <h3>Average Rating</h3>
          <p>⭐ {analytics.averageRating.toFixed(1)}</p>
        </div>

        <div className="card">
          <h3>5 ⭐ Reviews</h3>
          <p>{getRatingCount(5)}</p>
        </div>

        <div className="card">
          <h3>4 ⭐ Reviews</h3>
          <p>{getRatingCount(4)}</p>
        </div>

        <div className="card">
          <h3>1 ⭐ Reviews</h3>
          <p>{getRatingCount(1)}</p>
        </div>
      </div>

      {/* ----------- FILTERS ----------- */}

      <div className="review-filters">
        <div>
          <input
            type="text"
            placeholder="Search by User ID"
            value={userIdFilter}
            onChange={(e) => setUserIdFilter(e.target.value)}
          />
          <button onClick={filterByUser}>Search</button>
        </div>

        <div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />

          <button onClick={filterByDate}>Filter</button>
        </div>

        <button className="reset-btn" onClick={resetFilters}>
          Reset
        </button>
      </div>

      {/* ----------- REVIEWS TABLE ----------- */}

      <div className="review-table">
        {reviews.length === 0 ? (
          <p>No reviews found</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {reviews.map((review) => (
                <tr key={review._id}>
                  <td>{review.userId?.name || "Unknown"}</td>
                  <td>{review.userId?.email || "-"}</td>
                  <td>⭐ {review.rating}</td>
                  <td>{review.comment}</td>
                  <td>
                    {review.createdAt
                      ? new Date(review.createdAt).toLocaleDateString()
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminReviews;
