import type { Bilingual } from '../domain/types';

export const GUIDE: { atTheStall: Bilingual[]; goodGuest: Bilingual[] } = {
  atTheStall: [
    { en: 'Find a free stool and sit down; there is no queue and no waiter.', vi: 'Tìm một chiếc ghế trống và ngồi xuống; không phải xếp hàng, cũng không có người phục vụ.' },
    { en: 'Say the dish name, or show your card.', vi: 'Nói tên món, hoặc đưa thẻ gọi món của bạn.' },
    { en: 'Taste first, then add herbs, lime, chili or sauce.', vi: 'Nếm thử trước, rồi mới thêm rau thơm, chanh, ớt hoặc nước chấm.' },
    { en: 'Pay cash when you finish; ask "Bao nhiêu tiền?"', vi: 'Trả tiền mặt khi ăn xong; hỏi "Bao nhiêu tiền?"' },
    { en: 'At busy times, free the seat when you are done.', vi: 'Lúc đông khách, ăn xong hãy nhường chỗ cho người khác.' },
  ],
  goodGuest: [
    { en: 'Greet the owner.', vi: 'Chào chủ quán.' },
    { en: 'Ask before filming ("Cho em quay được không ạ?").', vi: 'Hỏi trước khi quay phim ("Cho em quay được không ạ?").' },
    { en: 'Do not ask the stall to change its recipe.', vi: 'Đừng nhờ quán đổi công thức.' },
    { en: 'Wet tissues on the table may cost a little extra.', vi: 'Khăn ướt trên bàn có thể tính thêm một ít tiền.' },
  ],
};
