import { Link, useLocation } from "react-router-dom";
import "./Breadcrumbs.css";

const LABELS = {
  dinner: "Dinner",
  lunch: "Lunch",
  cart: "Cart",
  order: "Checkout",
};

function parseMealFromSearch(search) {
  try {
    const sp = new URLSearchParams(search || "");
    return sp.get("meal") === "lunch" ? "lunch" : "dinner";
  } catch {
    return "dinner";
  }
}

const Breadcrumbs = () => {
  const location = useLocation();
  const path = location.pathname || "/";

  const cartMeal = parseMealFromSearch(location.search);
  const orderMeal =
    location.state?.meal === "lunch"
      ? "lunch"
      : location.state?.meal === "dinner"
        ? "dinner"
        : null;

  const crumbs = [{ label: "Home", to: "/" }];

  if (path === "/dinner") {
    crumbs.push({ label: LABELS.dinner, to: null });
  } else if (path === "/lunch") {
    crumbs.push({ label: LABELS.lunch, to: null });
  } else if (path === "/cart") {
    crumbs.push({
      label: cartMeal === "lunch" ? LABELS.lunch : LABELS.dinner,
      to: cartMeal === "lunch" ? "/lunch" : "/dinner",
    });
    crumbs.push({ label: LABELS.cart, to: null });
  } else if (path === "/order") {
    if (orderMeal) {
      crumbs.push({
        label: orderMeal === "lunch" ? LABELS.lunch : LABELS.dinner,
        to: orderMeal === "lunch" ? "/lunch" : "/dinner",
      });
      crumbs.push({
        label: LABELS.cart,
        to: orderMeal === "lunch" ? "/cart?meal=lunch" : "/cart",
      });
    } else {
      crumbs.push({ label: LABELS.cart, to: "/cart" });
    }
    crumbs.push({ label: LABELS.order, to: null });
  }

  if (crumbs.length <= 1) return null;

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol className="breadcrumbs__list">
        {crumbs.map((c, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <li key={`${c.label}-${idx}`} className="breadcrumbs__item">
              {isLast || !c.to ? (
                <span aria-current={isLast ? "page" : undefined}>{c.label}</span>
              ) : (
                <Link to={c.to}>{c.label}</Link>
              )}
              {!isLast ? (
                <span className="breadcrumbs__sep" aria-hidden="true">
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;

