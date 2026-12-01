import type {NextConfig} from 'next';

const config: NextConfig = {
	transpilePackages: ['@viup/core', '@viup/publish', '@viup/brain', '@viup/video'],
	serverExternalPackages: ['@libsql/client', '@iconify-json/fluent-emoji-flat'],
	allowedDevOrigins: ['127.0.0.1'],
	experimental: {
		agentUpgrade: 'security',
	},
};

export default config;
