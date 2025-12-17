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

// Update Dinner Config
export const updateDinnerConfig = async (req, res) => {
  try {
    const { orderClosingHour, nextDinnerDisplayHour, showCurrDinner } =
      req.body;

    let config = await Config.findOne();

    if (!config) config = new Config(req.body);
    else {
      if (orderClosingHour !== undefined)
        config.orderClosingHour = orderClosingHour;
      if (nextDinnerDisplayHour !== undefined)
        config.nextDinnerDisplayHour = nextDinnerDisplayHour;
      if (showCurrDinner !== undefined) config.showCurrDinner = showCurrDinner;
    }

    await config.save();
    res.json({ success: true, message: "Dinner config updated", config });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Failed to update config" });
  }
};
