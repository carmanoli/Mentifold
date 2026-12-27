import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const nextConfig: NextConfig = {
  agentRules: false,
  output: "export",
  basePath: "/Mentifold",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default function configureNext(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      ...nextConfig,
      output: undefined,
      basePath: "",
      allowedDevOrigins: process.env.LEARNING_VAULT_DEV_ORIGINS?.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    };
  }

  return nextConfig;
}
