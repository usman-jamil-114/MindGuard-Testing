import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import path from "node:path";
import { config as loadEnv } from "dotenv";

// One .env at the repo root is shared by web and db.
loadEnv({ path: path.resolve(process.cwd(), "../../.env"), quiet: true });

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  agentRules: false,
  transpilePackages: ["@mindguard/shared", "@mindguard/db", "@mindguard/ai"],
  serverExternalPackages: ["pg", "@prisma/adapter-pg"],
  turbopack: { root: path.resolve(process.cwd(), "../..") },
};

export default withNextIntl(nextConfig);
