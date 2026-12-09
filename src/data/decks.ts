export interface DeckSlide {
  index: number
  chapter: string
  title: string
  caption: string
  imageSrc: string
  thumbSrc: string
}

export interface PresentationDeck {
  id: string
  title: string
  englishSubtitle: string
  description: string
  category: string
  aspect: string
  fileSize: string
  tags: string[]
  accent: string
  coverSrc: string
  downloadSrc: string
  downloadName: string
  previewIndices: number[]
  slides: DeckSlide[]
}

export const decks: PresentationDeck[] = [
  {
    id: 'shanhe-ruhua',
    title: '山河入画 · 东方极致美学',
    englishSubtitle: 'Oriental aesthetics',
    description: '一卷山河色，半部华夏史。以十一幅东方意境画卷巡礼华夏五色观、青绿千里、朱墙鎏金、天青入窑、水墨留白、盛唐敦煌与宋代雅集。',
    category: '国风视觉演示',
    aspect: '16:9 宽屏',
    fileSize: '24.9 MB',
    tags: ['11 页美学特展', '青绿山水 & 敦煌', '宋瓷天青 & 水墨', '站内沉浸放映', '原版 PPTX 下载'],
    accent: '#3B9B8E',
    coverSrc: './decks/shanhe-ruhua/slide-01.jpg',
    downloadSrc: './decks/shanhe-ruhua/shanhe-ruhua.pptx',
    downloadName: '山河入画_东方极致美学.pptx',
    previewIndices: [0, 3, 4, 7],
    slides: [
      {
        index: 0,
        chapter: '封面 · 特展序幕',
        title: '山河入画 · 东方极致美学特展',
        caption: '中国传统色与东方意境巡礼 — 一卷山河色，半部华夏史。',
        imageSrc: './decks/shanhe-ruhua/slide-01.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-01.jpg',
      },
      {
        index: 1,
        chapter: 'PROLOGUE · 序章',
        title: '何为东方意境',
        caption: '中国美学不求形似之极，而求留白处万象自生——计白当黑，虚实相生。',
        imageSrc: './decks/shanhe-ruhua/slide-02.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-02.jpg',
      },
      {
        index: 2,
        chapter: 'COSMOLOGY · 华夏五色观',
        title: '五正色：天地运行的色彩秩序',
        caption: '《礼记》：“五色成文而不乱”——青、赤、黄、白、黑映照四季五行。',
        imageSrc: './decks/shanhe-ruhua/slide-03.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-03.jpg',
      },
      {
        index: 3,
        chapter: 'ACT I · 青绿山水',
        title: '青绿千里：大宋矿彩的巅峰绝唱',
        caption: '致敬北宋王希孟《千里江山图》，拆解墨稿、赭石、石绿、石青、泥金五层设色工艺。',
        imageSrc: './decks/shanhe-ruhua/slide-04.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-04.jpg',
      },
      {
        index: 4,
        chapter: 'ACT II · 紫禁宫阙',
        title: '朱墙鎏金：建筑力学与色彩礼制',
        caption: '六百年紫禁城的 11.4° 举折飞檐黄金倾角与宫墙琉璃礼制。',
        imageSrc: './decks/shanhe-ruhua/slide-05.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-05.jpg',
      },
      {
        index: 5,
        chapter: 'ACT III · 宋瓷极简',
        title: '天青入窑：玛瑙入釉，似玉非玉',
        caption: '雨过天青云破处，这般颜色做将来——北宋汝窑温润失透的极简器韵。',
        imageSrc: './decks/shanhe-ruhua/slide-06.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-06.jpg',
      },
      {
        index: 6,
        chapter: 'ACT IV · 水墨留白',
        title: '墨分五色：运墨而五色具',
        caption: '焦、浓、重、淡、清五层松烟墨韵流转，穷尽山川晴雨与天地万象。',
        imageSrc: './decks/shanhe-ruhua/slide-07.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-07.jpg',
      },
      {
        index: 7,
        chapter: 'ACT V · 盛唐敦煌',
        title: '敦煌飞天：跨越千年的丝路矿彩华章',
        caption: '吴带当风的飞动韵律，青金石、朱砂、孔雀石与真金贴箔入壁不褪。',
        imageSrc: './decks/shanhe-ruhua/slide-08.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-08.jpg',
      },
      {
        index: 8,
        chapter: 'ACT VI · 宋代雅集',
        title: '文人四艺：将诗意安放于日常器物',
        caption: '《梦粱录》：“烧香点茶，挂画插花，四般闲事，不宜累家。”',
        imageSrc: './decks/shanhe-ruhua/slide-09.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-09.jpg',
      },
      {
        index: 9,
        chapter: 'ACT VII · 当代焕新',
        title: '东方美学的当代回响',
        caption: '以壁为纸，以石为绘——传统正以克制的现代语法成为世界设计前沿。',
        imageSrc: './decks/shanhe-ruhua/slide-10.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-10.jpg',
      },
      {
        index: 10,
        chapter: 'EPILOGUE · 尾声',
        title: '山河无恙 · 东方长青',
        caption: '千年色韵犹在，万里风雅长存。感谢聆听。',
        imageSrc: './decks/shanhe-ruhua/slide-11.jpg',
        thumbSrc: './decks/shanhe-ruhua/thumb-11.jpg',
      },
    ],
  },
]
