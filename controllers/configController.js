import Config from "../models/configModel.js";

// Get Config
export const getConfig = async (req, res) => {
  try {
    let config = await Config.findOne();

    if (!config) {
      config = new Config();
      await config.save();
    }

    res.json({ success: true, config });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch config" });
  }
};

// Update ordering / visibility (admin). Accepts partial body — dinner vs lunch timings are independent.
export const updateDinnerConfig = async (req, res) => {
  try {
    const {
      orderClosingHour,
      nextDinnerDisplayHour,
      showCurrDinner,
      showCurrLunch,
      lunchOrderClosingHour,
      nextLunchDisplayHour,
    } = req.body;

    let config = await Config.findOne();

    if (!config) config = new Config(req.body);
    else {
      if (orderClosingHour !== undefined)
        config.orderClosingHour = orderClosingHour;
      if (nextDinnerDisplayHour !== undefined)
        config.nextDinnerDisplayHour = nextDinnerDisplayHour;
      if (showCurrDinner !== undefined) config.showCurrDinner = showCurrDinner;
      if (showCurrLunch !== undefined) config.showCurrLunch = showCurrLunch;
      if (lunchOrderClosingHour !== undefined)
        config.lunchOrderClosingHour = lunchOrderClosingHour;
      if (nextLunchDisplayHour !== undefined)
        config.nextLunchDisplayHour = nextLunchDisplayHour;
    }

    await config.save();
    res.json({ success: true, message: "Config updated", config });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to update config" });
  }
};
