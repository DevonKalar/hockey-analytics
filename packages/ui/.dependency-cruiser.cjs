/** @type {import("dependency-cruiser").IConfiguration} */
module.exports = {
  extends: "@forecheck/config/dependency-cruiser",
  forbidden: [
    {
      name: "ui-is-presentational",
      comment: "@forecheck/ui takes props. It never fetches or knows the app.",
      severity: "error",
      from: { path: "^src" },
      to: { path: ["apps/", "@tanstack/(react-)?query", "openapi-fetch"] },
    },
  ],
};
