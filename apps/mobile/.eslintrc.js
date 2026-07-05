module.exports = {
  extends: "expo",
  ignorePatterns: ["/dist/*"],
  rules: {
    // eslint-config-expo targets an older @typescript-eslint that still had
    // this rule; the workspace's hoisted (newer) version removed it in favor
    // of @typescript-eslint/no-empty-object-type and friends.
    "@typescript-eslint/ban-types": "off",
  },
  overrides: [
    {
      files: ["metro.config.js", "babel.config.js", "tailwind.config.js"],
      env: { node: true },
    },
  ],
};
