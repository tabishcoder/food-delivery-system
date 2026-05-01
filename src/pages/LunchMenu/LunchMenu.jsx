import CurrentLunch from "../../components/CurrentLunch/CurrentLunch";
import Breadcrumbs from "../../components/Breadcrumbs/Breadcrumbs";

const LunchMenu = () => {
  return (
    <div className="home-container">
      <Breadcrumbs />
      <CurrentLunch />
    </div>
  );
};

export default LunchMenu;

