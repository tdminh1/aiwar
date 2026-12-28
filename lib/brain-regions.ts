import type { DairTopic } from "@/lib/dair-topics";
import type { Locale } from "@/lib/i18n";

type Region = {
  color: string;
  /** Color of the name and the dots on it. */
  ink: string;
  /** Lines of the name, and where the first one is centered. */
  label: Record<Locale, string[]>;
  at: [x: number, y: number];
  /** Font size of the name, in map units. */
  size: number;
  /** What this part of a human brain does, and so why the topic is here. */
  why: Record<Locale, string>;
};

const CREAM = "#fff8ea";
const INK = "#1e1f1f";

export const BRAIN_REGIONS: Record<DairTopic, Region> = {
  agents: {
    color: "#ff6719",
    ink: INK,
    label: { vi: ["Agent"], en: ["Agents"] },
    at: [430, 250],
    size: 34,
    why: {
      vi: "Nằm ở thùy trán, nơi con người lên kế hoạch và điều khiển hành động.",
      en: "In the frontal lobe, where people plan and control what they do.",
    },
  },
  evaluation: {
    color: "#a9d3e2",
    ink: INK,
    label: { vi: ["Đánh giá"], en: ["Evaluation"] },
    at: [780, 250],
    size: 26,
    why: {
      vi: "Nằm ở thùy đỉnh, nơi con người ước lượng số lượng và khoảng cách.",
      en: "In the parietal lobe, where people judge amounts and distances.",
    },
  },
  training: {
    color: "#8cc3ae",
    ink: INK,
    label: { vi: ["Huấn luyện"], en: ["Training"] },
    at: [812, 590],
    size: 22,
    why: {
      vi: "Nằm ở tiểu não, nơi con người luyện động tác bằng cách sửa dần lỗi sai.",
      en: "In the cerebellum, which learns movements by correcting mistakes.",
    },
  },
  reasoning: {
    color: "#f3bb3c",
    ink: INK,
    label: { vi: ["Suy luận"], en: ["Reasoning"] },
    at: [160, 350],
    size: 22,
    why: {
      vi: "Nằm ở phần trước nhất của thùy trán, nơi con người cân nhắc và giải quyết vấn đề.",
      en: "At the very front of the frontal lobe, where people weigh options and solve problems.",
    },
  },
  memory: {
    color: "#0e5c46",
    ink: CREAM,
    label: { vi: ["Bộ nhớ"], en: ["Memory"] },
    at: [602, 500],
    size: 21,
    why: {
      vi: "Nằm ở thùy thái dương, gần hồi hải mã, nơi hình thành ký ức mới.",
      en: "In the temporal lobe, near the hippocampus, where new memories form.",
    },
  },
  safety: {
    color: "#f2a3b6",
    ink: INK,
    label: { vi: ["An toàn"], en: ["Safety"] },
    at: [424, 545],
    size: 21,
    why: {
      vi: "Nằm gần hạch hạnh nhân, nơi phát hiện mối nguy.",
      en: "Near the amygdala, which spots danger.",
    },
  },
  code: {
    color: "#24303f",
    ink: CREAM,
    label: { vi: ["Lập trình"], en: ["Code"] },
    at: [306, 455],
    size: 21,
    why: {
      vi: "Nằm ở vùng Broca, nơi con người tạo ra câu nói.",
      en: "In Broca's area, where people put sentences together.",
    },
  },
  "reinforcement-learning": {
    color: "#6b2350",
    ink: CREAM,
    label: { vi: ["Học tăng cường"], en: ["Reinforcement", "learning"] },
    at: [694, 405],
    size: 19,
    why: {
      vi: "Nằm gần thể vân ở sâu trong não, nơi con người học từ phần thưởng.",
      en: "Near the striatum, deep in the brain, where people learn from rewards.",
    },
  },
  efficiency: {
    color: "#4457c0",
    ink: CREAM,
    label: { vi: ["Hiệu quả", "tính toán"], en: ["Efficiency"] },
    at: [640, 640],
    size: 17,
    why: {
      vi: "Nằm ở thân não, nơi giữ nhịp tim và nhịp thở mà ta không cần nghĩ tới.",
      en: "In the brainstem, which keeps the heart and lungs going without a thought.",
    },
  },
  multimodal: {
    color: "#d8442f",
    ink: CREAM,
    label: { vi: ["Đa", "phương thức"], en: ["Multimodal"] },
    at: [862, 412],
    size: 17,
    why: {
      vi: "Nằm ở thùy chẩm, nơi xử lý hình ảnh từ mắt.",
      en: "In the occipital lobe, which processes what the eyes see.",
    },
  },
};
