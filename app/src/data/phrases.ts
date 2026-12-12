export interface Phrase {
  /** What the visitor says or shows, in Vietnamese. Only what `/api/say` accepts: no full stops or colons. */
  vi: string;
  en: string;
}

export type PhraseGroup = 'ordering' | 'changes' | 'diet' | 'paying' | 'manners';

/** The sentences a visitor needs at a stall. None names the vendor or the visitor, so each fits any owner; "ạ" keeps it polite. */
export const PHRASES: Record<PhraseGroup, Phrase[]> = {
  ordering: [
    { vi: 'Cho một phần này ạ', en: 'One of this, please (point at it)' },
    { vi: 'Cho hai bát phở bò ạ', en: 'Two bowls of beef phở, please' },
    { vi: 'Món này có gì vậy ạ?', en: 'What is in this dish?' },
    { vi: 'Món nào bán chạy nhất ạ?', en: 'Which dish sells best?' },
    { vi: 'Cho một phần nhỏ thôi ạ', en: 'A small portion, please' },
    { vi: 'Ăn tại đây ạ', en: 'Eating here' },
    { vi: 'Mang đi ạ', en: 'Take away, please' },
  ],
  changes: [
    { vi: 'Cho ít cay thôi ạ', en: 'Not too spicy, please' },
    { vi: 'Không cay ạ', en: 'No chili, please' },
    { vi: 'Cho thêm ớt ạ', en: 'More chili, please' },
    { vi: 'Không cho rau thơm ạ', en: 'No herbs, please' },
    { vi: 'Cho thêm chanh ạ', en: 'More lime, please' },
    { vi: 'Cho nước chấm riêng ạ', en: 'Dipping sauce on the side, please' },
    { vi: 'Không cho đá ạ', en: 'No ice, please' },
    { vi: 'Ít đường thôi ạ', en: 'Less sugar, please' },
  ],
  diet: [
    { vi: 'Tôi ăn chay ạ', en: 'I am vegetarian' },
    { vi: 'Tôi không ăn thịt lợn ạ', en: 'I do not eat pork' },
    { vi: 'Món này có thịt không ạ?', en: 'Does this dish have meat?' },
    { vi: 'Nước dùng nấu bằng xương không ạ?', en: 'Is the broth made with bones?' },
    { vi: 'Món này có nước mắm không ạ?', en: 'Does this dish have fish sauce?' },
    { vi: 'Tôi bị dị ứng đậu phộng, món này có không ạ?', en: 'I am allergic to peanuts. Does this have any?' },
    { vi: 'Tôi bị dị ứng tôm cua, món này có không ạ?', en: 'I am allergic to shrimp and crab. Does this have any?' },
    { vi: 'Bỏ ra giúp tôi được không ạ?', en: 'Can you leave it out for me?' },
  ],
  paying: [
    { vi: 'Bao nhiêu tiền ạ?', en: 'How much is it?' },
    { vi: 'Tính tiền giúp tôi ạ', en: 'The bill, please' },
    { vi: 'Giá này đã gồm hết chưa ạ?', en: 'Is everything included in this price?' },
    { vi: 'Khăn ướt này có tính tiền không ạ?', en: 'Do the wet tissues cost extra?' },
    { vi: 'Quán có nhận chuyển khoản không ạ?', en: 'Do you take bank transfer?' },
  ],
  manners: [
    { vi: 'Xin chào ạ', en: 'Hello' },
    { vi: 'Cảm ơn ạ, ngon lắm!', en: 'Thank you, it was delicious!' },
    { vi: 'Xin lỗi ạ', en: 'Sorry / excuse me' },
    { vi: 'Tôi quay video được không ạ?', en: 'May I film?' },
  ],
};

export const PHRASE_GROUPS: readonly PhraseGroup[] = ['ordering', 'changes', 'diet', 'paying', 'manners'];
