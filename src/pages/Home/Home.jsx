import React, { useRef } from "react";
import "./Home.css";
import Header from "../../components/Header/Header";
import CurrentDinner from "../../components/CurrentDinner/CurrentDinner";

const Home = () => {
  const currDinnerRef = useRef(null); // ref for CurrentDinner

  return (
    <div>
      <Header currDinnerRef={currDinnerRef} />
      
      <div ref={currDinnerRef}>
        <CurrentDinner />
      </div>
    </div>
  );
};

export default Home;
