import type {NextConfig} from 'next';

const config: NextConfig = {
	transpilePackages: ['@viup/core'],
	serverExternalPackages: ['@libsql/client'],
	experimental: {
		agentUpgrade: 'security',
	},
};

export default config;
