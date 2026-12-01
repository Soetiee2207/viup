// 4 trụ cột nội dung (Content Pillars) tập trung 100% TikTok Gen Z: "Những điều lạ"
export type SourceMode = 'required' | 'optional' | false;

export type Format = {
	id: string;
	label: string;
	sourceMode: SourceMode;
	story: boolean;
	writer: string;
	accuracy: string;
	essentials: string;
};

export const FORMATS: Record<string, Format> = {
	'weird-mystery': {
		id: 'weird-mystery',
		label: 'Bí ẩn đời thực',
		sourceMode: 'optional',
		story: true,
		writer: `Trụ cột WEIRD-MYSTERY (Bí ẩn đời thực / Glitch in the Matrix / địa điểm kỳ dị):
- Chủ đề: hiện tượng lạ có thật ngoài đời, địa điểm kỳ bí trên Google Maps, vụ mất tích/bí ẩn chưa có lời giải, trùng hợp rợn người.
- Giọng kể: tò mò, hồi hộp nhẹ kiểu kể chuyện đêm khuya cho Gen Z, cuốn hút từ giây đầu tiên nhưng vẫn tự nhiên, gần gũi.
- Có thể dùng nhân vật "guest" (vd: Nhân Chứng, Tín Hiệu Lạ, Hộp Đen) khi kể theo lối đối thoại 2 nhân vật, hoặc người dẫn chuyện kể trực tiếp.
- CẤU TRÚC (8–13 câu, tổng 110–170 chữ ≈ 45–60 giây, mỗi câu ≤ 22 chữ):
  1. Câu 1 = HOOK 3 giây: cảnh báo / câu hỏi nghịch lý / chi tiết lạ khiến người xem phải dừng lướt.
  2. Bối cảnh: ở đâu, khi nào, chuyện gì bất thường đã xảy ra.
  3. Diễn biến / các manh mối leo thang (mỗi 2–3 câu có chi tiết bất ngờ hơn).
  4. Cú lật hoặc giả thuyết rợn người / khoa học nhất.
  5. Câu chốt kích thích tranh luận dưới bình luận (CTA mở).`,
		accuracy: `Nếu có NGUỒN kèm theo, mọi mốc thời gian, địa điểm, tên riêng và sự kiện phải khớp nguồn, không bịa chi tiết khoa học/lịch sử giả.
Phần dẫn dắt cảm xúc được phép sáng tạo nhưng không xuyên tạc sự kiện gốc.`,
		essentials: `Người xem phải nắm rõ: chuyện lạ gì đang xảy ra, ở đâu/bối cảnh nào, và chi tiết bí ẩn nhất chưa có lời giải hoặc cú twist cuối.`,
	},
	'dark-psych': {
		id: 'dark-psych',
		label: 'Tâm lý học Gen Z',
		sourceMode: 'optional',
		story: true,
		writer: `Trụ cột DARK-PSYCH (Tâm lý học thú vị / não bộ kỳ lạ / suy nghĩ 3h sáng):
- Chủ đề: hiệu ứng tâm lý Gen Z hay gặp (overthinking lúc 2–3h sáng, Deja Vu, hiệu ứng Spotlight, ảo giác âm thanh, phản ứng phòng vệ của não bộ).
- Giọng kể: sắc sảo, "bắt thóp" tâm lý người xem ("bạn có bao giờ thấy..."), khiến Gen Z gật gù "sao đúng thế".
- Không đưa lời khuyên y khoa hay chẩn đoán bệnh lý; chỉ giải thích hiện tượng tâm lý đời thường thú vị.
- Có thể tạo "guest" là Não Bộ / Tiềm Thức / Giấc Mơ để đối thoại hài hước mà sâu sắc.
- CẤU TRÚC (8–13 câu, tổng 110–170 chữ ≈ 45–60 giây, mỗi câu ≤ 22 chữ):
  1. Câu 1 = HOOK 3 giây: gãi đúng nỗi niềm/thói quen kỳ lạ Gen Z hay gặp.
  2. Gọi tên hiệu ứng / cơ chế của não bộ.
  3. Giải thích cơ chế "vì sao não lại làm vậy" bằng ví dụ đời thường.
  4. Chi tiết bất ngờ (twist) về cách kiểm soát hoặc mặt tối thú vị của hiện tượng.
  5. Câu hỏi kéo bình luận ("Bạn có hay bị vậy lúc nửa đêm không?").`,
		accuracy: `Không bịa tên hội chứng/hiệu ứng tâm lý không có thật; nếu có nguồn đối chiếu thì phải đúng cơ chế. Không tư vấn chữa bệnh hay chẩn đoán tâm thần.`,
		essentials: `Phải gọi rõ tên hiện tượng/hiệu ứng hoặc mô tả chính xác hành vi tâm lý và giải thích được lý do cốt lõi.`,
	},
	'bizarre-fact': {
		id: 'bizarre-fact',
		label: 'Sự thật nghe như bịa',
		sourceMode: 'required',
		story: true,
		writer: `Trụ cột BIZARRE-FACT (Sự thật khoa học & lịch sử nghe như bịa nhưng có thật 100%):
- Chủ đề: sinh vật kỳ dị, sự thật lịch sử khó tin, cơ thể người, vũ trụ, đồ vật quen thuộc có nguồn gốc kỳ quặc.
- Có thể dùng nhân vật "guest" = chính đối tượng được nhân hóa (vd: Bạch Tuộc, Hạt Bụi Vũ Trụ, Quả Chuối) để đối thoại hài hước với Host, hoặc kể đơn.
- KIẾN THỨC:
  - MỌI thông tin sự thật phải lấy từ NGUỒN bên dưới. Không thêm con số, tên riêng ngoài nguồn.
  - Nếu NGUỒN không đủ trả lời đúng chủ đề: đặt "covered": false.
  - Đổi đơn vị sang đơn vị quen thuộc (kg, lít, mét, °C), làm tròn dễ nghe, ghi vào "facts" kèm câu trích nguyên văn.
  - Gọi đúng TÊN đối tượng, nói rõ Ở ĐÂU/KHI NÀO và ít nhất 1 con số ấn tượng nếu nguồn có.
- CẤU TRÚC (8–13 câu, tổng 110–170 chữ ≈ 45–60 giây, mỗi câu ≤ 22 chữ):
  1. Hook gây sốc ngay 3 giây đầu.
  2. Giới thiệu đối tượng + sự thật nghịch lý.
  3. Giải thích nguyên nhân + con số cụ thể.
  4. Twist bất ngờ nhất + câu hỏi bình luận cuối video.`,
		accuracy: `Mỗi thông tin sự thật trong kịch bản phải có bằng chứng trong NGUỒN. Con số/quan hệ nhân quả sai hoặc bịa = điểm ≤ 2.`,
		essentials: `Người xem biết rõ: đối tượng TÊN gì, ở đâu/bối cảnh nào, và có ít nhất 1 con số hoặc sự thật cốt lõi chứng minh được từ nguồn.`,
	},
	'internet-lore': {
		id: 'internet-lore',
		label: 'Chuyện lạ Internet',
		sourceMode: 'optional',
		story: true,
		writer: `Trụ cột INTERNET-LORE (Chuyện lạ trên mạng / thí nghiệm điên rồ / luật lệ kỳ quặc):
- Chủ đề: câu chuyện viral kỳ quặc trên Reddit/Internet, luật lệ oái oăm có thật ở các nước, thí nghiệm xã hội/khoa học điên rồ trong lịch sử, easter egg bí ẩn.
- Giọng kể: nhanh, bắt nhịp meme/văn hóa mạng Gen Z, lôi cuốn từng nhịp.
- CẤU TRÚC (8–13 câu, tổng 110–170 chữ ≈ 45–60 giây, mỗi câu ≤ 22 chữ):
  1. Hook mở đầu đánh thẳng vào sự việc vô lý nhất.
  2. Kể nhanh diễn biến câu chuyện / thí nghiệm / điều luật.
  3. Hệ quả dở khóc dở cười hoặc bất ngờ không ai ngờ tới.
  4. Kết mở hỏi ý kiến người xem.`,
		accuracy: `Nếu có NGUỒN phải bám sát sự thật nguồn; không gán ghép tin đồn thất thiệt liên quan người thật còn sống hoặc thương hiệu nhạy cảm.`,
		essentials: `Nêu rõ câu chuyện/luật/thí nghiệm là gì, diễn ra ở đâu hoặc cộng đồng nào, và điểm kỳ quặc nhất của nó.`,
	},
};

export const getFormat = (id: string) => {
	const f = FORMATS[id];
	if (!f) throw new Error(`Không có pillar "${id}". Có: ${Object.keys(FORMATS).join(', ')}`);
	return f;
};
