const { chromium } = require("playwright");
module.exports = () =>
  chromium.launch({
    args: process.env.CB_SINGLE_PROCESS
      ? ["--single-process", "--disable-gpu", "--no-zygote"]
      : [],
  });
