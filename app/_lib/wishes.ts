export type Message = {
  title: string;
  /** Short line between the title and the body. */
  lead?: string;
  body: string;
};

/**
 * One message per frame, leading up to the wish the visitor opens. The
 * non-breaking spaces keep two-syllable words of the titles on one line.
 */
export const MESSAGES = [
  {
    title: "Merry Christmas",
    lead: "Một mùa Giáng sinh an lành nhé!",
    body: "Giữa những ngày cuối năm bận rộn, mong bạn có một khoảnh khắc thật bình yên.",
  },
  {
    title: "Giáng\u00a0sinh đã đến\u00a0rồi!",
    body: "Một chút se lạnh, ánh đèn lung linh và những giai điệu quen thuộc. Có lẽ điều đẹp nhất của Giáng sinh chính là cảm giác được sẻ chia yêu thương.",
  },
  {
    title: "Gửi bạn một lời chúc",
    body: "Mong những điều chưa kịp hoàn thành sẽ có cơ hội bắt đầu lại, những ngày mệt mỏi được thay bằng niềm vui, và những dự định phía trước dần trở thành hiện thực.",
  },
] as const satisfies readonly Message[];

/** Keep each body under about 150 characters, so it fits the wish slot. */
export const WISHES: readonly Message[] = [
  {
    title: "Bình\u00a0yên nhé!",
    body: "Mong bạn tìm được một góc nhỏ ấm áp để nghỉ ngơi, tạm gác lại bộn bề và thấy lòng mình nhẹ hơn sau một năm dài.",
  },
  {
    title: "Bạn đã làm rất\u00a0tốt",
    body: "Một năm qua có thể không dễ dàng, nhưng bạn đã đi đến tận đây. Giáng sinh này, hãy dành cho mình một chút tự hào.",
  },
  {
    title: "Luôn có nơi để\u00a0về",
    body: "Dù đi xa đến đâu, mong bạn luôn có một ngọn đèn còn sáng, một bữa cơm còn nóng và một người đang chờ.",
  },
  {
    title: "Thêm một lần bắt\u00a0đầu",
    body: "Điều gì còn dang dở, mong bạn có đủ can đảm để bắt đầu lại. Năm mới vẫn còn nguyên những trang chưa viết.",
  },
  {
    title: "Ấm\u00a0áp từ bên\u00a0trong",
    body: "Trời ngoài kia có thể rất lạnh, chỉ mong trong lòng bạn luôn đủ ấm để mỉm cười và đủ đầy để sẻ chia.",
  },
  {
    title: "Những điều nhỏ\u00a0bé",
    body: "Một tin nhắn hỏi thăm, một bài hát cũ, một cái ôm thật chặt. Mong mùa Noel này mang đến cho bạn thật nhiều niềm vui như thế.",
  },
  {
    title: "Đêm nay sum\u00a0vầy",
    body: "Chúc gia đình bạn một đêm Giáng sinh rộn rã tiếng cười, để nhiều năm sau nhắc lại vẫn thấy lòng ấm áp.",
  },
  {
    title: "Đi về phía ánh\u00a0sáng",
    body: "Mong con đường phía trước luôn có một vì sao dẫn lối, và mỗi bước đi đều đưa bạn đến gần hơn với điều mình mong ước.",
  },
  {
    title: "Khép lại nhẹ\u00a0nhàng",
    body: "Chuyện buồn của năm cũ, hãy để tuyết phủ lên và ngủ yên. Mong bạn bước sang năm mới với một trái tim thật nhẹ.",
  },
  {
    title: "Cảm\u00a0ơn vì có\u00a0bạn",
    body: "Cảm ơn bạn đã là một phần của năm vừa qua. Mong những điều tử tế bạn trao đi sẽ quay về vào lúc bạn cần nhất.",
  },
  {
    title: "Thương mình nhiều\u00a0hơn",
    body: "Bạn đã lo cho mọi người suốt cả năm rồi. Giáng sinh này, nhớ để dành món quà đầu tiên cho chính mình nhé.",
  },
  {
    title: "Điều\u00a0kỳ\u00a0diệu đang\u00a0đến",
    body: "Có những điều tốt đẹp chỉ đến muộn một chút thôi. Mong bạn vẫn giữ niềm tin, và điều bạn chờ đợi sẽ sớm gõ cửa.",
  },
];
