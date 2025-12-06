import React, { useState } from 'react'
import './Home.css'
import Header from '../../components/Header/Header'

import AppDownload from '../../components/AppDownload/AppDownload'
import CurrentDinner from "../../components/CurrentDinner/CurrentDinner";

const Home = () => {
  
  return (
    <div>
      <Header/>
      

      <CurrentDinner/>


      {/* <AppDownload/> */}
    </div>
  )
}

export default Home
