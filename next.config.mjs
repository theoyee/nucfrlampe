/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/news",
        destination: "/newsroom/",
        permanent: true,
      },
      {
        source: "/news/",
        destination: "/newsroom/",
        permanent: true,
      },
      {
        source: "/membership",
        destination: "/member-services/",
        permanent: true,
      },
      {
        source: "/membership/",
        destination: "/member-services/",
        permanent: true,
      },
      {
        source: "/workers-rights",
        destination: "/about/#objectives",
        permanent: true,
      },
      {
        source: "/workers-rights/",
        destination: "/about/#objectives",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
