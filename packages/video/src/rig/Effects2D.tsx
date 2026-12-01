import React from 'react';
import type {Emotion, Pose} from '../types';

export const Effects2D: React.FC<{emotion: Emotion; pose: Pose; t: number}> = ({emotion, pose, t}) => {
	const bob = Math.sin(t * 5) * 6;

	return (
		<g>
			{/* Dấu hỏi chấm khi suy nghĩ / nghi ngờ */}
			{(pose === 'think' || emotion === 'nghingo') && (
				<g transform={`translate(322, ${72 + bob}) rotate(12)`}>
					<text fontSize={62} fontWeight={900} fill="#f5b841" stroke="#0f172a" strokeWidth={4} paintOrder="stroke">
						?
					</text>
				</g>
			)}

			{/* Dấu chấm than khi ngạc nhiên / shock */}
			{(emotion === 'ngacnhien' || pose === 'shock') && pose !== 'mindblown' && (
				<g transform={`translate(318, ${68 + bob}) rotate(10)`}>
					<text fontSize={66} fontWeight={900} fill="#fb7185" stroke="#0f172a" strokeWidth={4} paintOrder="stroke">
						!
					</text>
				</g>
			)}

			{/* Giọt mồ hôi khi hoảng hốt / buồn */}
			{(emotion === 'hoanghot' || emotion === 'buon') && (
				<path
					d={`M 278 ${102 + Math.abs(bob)} Q 290 ${122 + Math.abs(bob)} 278 ${132 + Math.abs(bob)} Q 266 ${122 + Math.abs(bob)} 278 ${102 + Math.abs(bob)} Z`}
					fill="#38bdf8"
					stroke="#0f172a"
					strokeWidth={3}
				/>
			)}

			{/* Tia bùng nổ mindblown */}
			{pose === 'mindblown' && (
				<g transform={`translate(210, 48) scale(${1 + Math.sin(t * 14) * 0.08})`}>
					{[-55, -25, 0, 25, 55].map((ang, i) => (
						<line
							key={i}
							x1={Math.sin((ang * Math.PI) / 180) * 35}
							y1={-Math.cos((ang * Math.PI) / 180) * 18}
							x2={Math.sin((ang * Math.PI) / 180) * 85}
							y2={-Math.cos((ang * Math.PI) / 180) * 60}
							stroke="#f5b841"
							strokeWidth={6}
							strokeLinecap="round"
						/>
					))}
				</g>
			)}
		</g>
	);
};
