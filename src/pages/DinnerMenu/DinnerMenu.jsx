import CurrentDinner from "../../components/CurrentDinner/CurrentDinner";
import Breadcrumbs from "../../components/Breadcrumbs/Breadcrumbs";

const DinnerMenu = () => {
  return (
    <div className="home-container">
      <Breadcrumbs />
      <CurrentDinner />
    </div>
  );
};

export default DinnerMenu;

