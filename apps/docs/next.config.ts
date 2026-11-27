import type { NextConfig } from "next";

const config: NextConfig = {
	reactStrictMode: true,
	transpilePackages: ["@wrksz/docs"],
};

export default config;
