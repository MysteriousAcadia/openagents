/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    output: "export",
    trailingSlash: true,
    images: {
        unoptimized: true,
    },
    webpack: (config) => {
        config.resolve.fallback = {
            fs: false,
            net: false,
            tls: false,
            encoding: false,
            "pino-pretty": false,
            "@react-native-async-storage/async-storage": false,
        };
        return config;
    },
};

export default nextConfig;
