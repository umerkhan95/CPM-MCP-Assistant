import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@openai/agents', 'eventsource'],
};

export default nextConfig;
