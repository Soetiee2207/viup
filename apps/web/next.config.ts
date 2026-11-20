import type {NextConfig} from 'next';

const config: NextConfig = {
	transpilePackages: ['@viup/core', '@viup/publish'],
	serverExternalPackages: ['@libsql/client'],
	// App desktop mở 127.0.0.1:3210; khi cổng đó là `npm run dev` thì Next chặn JS dev từ origin này -> nút bấm không chạy
	allowedDevOrigins: ['127.0.0.1'],
};

export default config;
