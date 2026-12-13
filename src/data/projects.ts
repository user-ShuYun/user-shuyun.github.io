export type ProjectStatus = 'live' | 'building' | 'planned'
export type Cover = 'race' | 'vault' | 'omikuji' | 'wick' | 'letter' | 'snowline' | 'pulse' | 'clip' | 'generic'

export interface Project {
  id: string
  title: string
  englishSubtitle: string
  description: string
  category: string
  tags: string[]
  status: ProjectStatus
  url: string
  accent: string
  template: Cover
  coverImage?: string
  featured?: boolean
}

// 同组按数组顺序展示；新分类会自动出现在筛选栏。
export const projects: Project[] = [
  {
    id: 'ashen-wick',
    title: '烬烛契约 · 暗黑肉鸽卡牌',
    englishSubtitle: 'Dark roguelike deckbuilder',
    description: '火光熄灭之前，不要直视牌桌对面。3 职业、48 张牌、18 件圣骸遗物与两阶段终焉 Boss。',
    category: '暗黑独立游戏',
    tags: ['三大守烛人职业', '48 张塔罗卡牌', '魂烛 × 侵蚀机制', '6 种随身魂瓶', '纯前端打开即玩'],
    status: 'live',
    url: 'https://user-shuyun.github.io/ashen-wick/',
    accent: '#F59E0B',
    template: 'wick',
    featured: true,
  },
  {
    id: 'below-snowline',
    title: '雪线以下 · 规则怪谈互动叙事',
    englishSubtitle: 'Interactive horror fiction',
    description: '去的时候是五个人。雪崩封山 14 天，在真假难辨的 13 条规则与 13 处地点间抉择，解锁 18 种多分支结局。',
    category: '互动叙事',
    tags: ['14 天孤村生存', '13 条真假规则', '18 种结局图鉴', '生成式 Web 音效', '自动存档续玩'],
    status: 'live',
    url: 'https://user-shuyun.github.io/below-snowline/',
    accent: '#7EB2DC',
    template: 'snowline',
    featured: true,
  },
  {
    id: 'floating-island',
    title: '云端星语浮空岛 · 3D 微缩景观',
    englishSubtitle: 'Stylized 3D floating diorama',
    description: '纯代码雕塑的潮玩风浮空岛微缩景观：含曲面红瓦观星小屋、旋转风车、云端瀑布、红围巾小白猫与底部星晶，支持 4 种棚拍光影与 GLB/OBJ/STL 实时导出。',
    category: '3D 模型',
    tags: ['3.9 万面纯代码建模', '4 种昼夜光影', '白模 / 拓扑线框', '一键导出 GLB / STL', '零依赖 WebGL2'],
    status: 'live',
    url: 'https://user-shuyun.github.io/floating-island/',
    accent: '#E58A63',
    template: 'generic',
    coverImage: './floating-island/cover.jpg',
    featured: true,
  },
  {
    id: 'lujiazui',
    title: '陆家嘴 · 上海浦东 3D 建筑模型',
    englishSubtitle: 'Interactive 3D urban diorama',
    description: '以东方明珠为原点的 560 米陆家嘴建筑微缩模型，支持 11 组观察机位、交互三维视口与 100 秒人车同行时间线。',
    category: '3D 模型',
    tags: ['11 组观察机位', 'Three.js 交互 3D', '100 秒人车循环', '上海三塔细部', '单页纯前端渲染'],
    status: 'live',
    url: 'https://user-shuyun.github.io/lujiazui/',
    accent: '#68B2CE',
    template: 'generic',
    coverImage: './lujiazui/cover.jpg',
    featured: true,
  },
  {
    id: 'mood-letter',
    title: '情绪来信 · 回声邮局',
    englishSubtitle: 'Emotional awareness micro-game',
    description: '拆开 10 封日常来信，选出最像你平时会做的回应；投递后领取专属情绪回信、五维剖析与今日微练习。',
    category: '治愈轻应用',
    tags: ['10 封日常来信', '原创明信片插画', '5 项情绪能力', '专属微练习建议', '零隐私收集'],
    status: 'live',
    url: 'https://user-shuyun.github.io/mood-letter/',
    accent: '#E2B15B',
    template: 'letter',
    featured: true,
  },
  {
    id: 'apexline',
    title: 'APEXLINE · 极线 3D 赛车',
    englishSubtitle: 'Arcade racing',
    description: '沿海岸追逐落日，在霓虹弯道漂移。四条赛道，随时发车。',
    category: '3D 互动游戏',
    tags: ['四大赛道', '道具大乱斗', '极限障碍赛', '幽灵车挑战', '手机电脑双端'],
    status: 'live',
    url: 'https://user-shuyun.github.io/3d-racing-game/',
    accent: '#FF5E1A',
    template: 'race',
    featured: true,
  },
  {
    id: 'localvault',
    title: 'LocalVault · 纯本地隐私媒体工作台',
    englishSubtitle: 'Privacy toolkit',
    description: '压图、加水印、转 GIF，把媒体处理留在自己的浏览器里。',
    category: '纯本地工具',
    tags: ['100% 本地 0 上传', '批量压图', '证件防盗水印', '视频转 GIF', '图片合 PDF'],
    status: 'live',
    url: 'https://user-shuyun.github.io/LocalVault/', // 可随时替换为实际发布路径。
    accent: '#10B981',
    template: 'vault',
    featured: true,
  },
  {
    id: 'omikuji',
    title: '小狐日签 · 日系治愈御神签',
    englishSubtitle: 'Daily omikuji',
    description: '摇筒听铃，抽一支今天的温柔签文。附今日宜忌、幸运色、5 分钟微动作与下签一键化煞符。',
    category: '治愈轻应用',
    tags: ['长按 / 摇一摇抽签', '离线神社音效', '今日宜忌幸运色', '5 分钟微动作', '下签一键化煞'],
    status: 'live',
    url: 'https://user-shuyun.github.io/omikuji/',
    accent: '#E06450',
    template: 'omikuji',
    featured: true,
  },
  {
    id: 'dunkleosteus',
    title: '沧海纪元 · 动态邓氏鱼',
    englishSubtitle: 'Dunkleosteus in motion',
    description: '全屏深海骨骼展厅：360° 检视晚泥盆世霸主骨甲与颌刃，一键切换游动、冲刺、捕食与转向动作。',
    category: '3D 模型',
    tags: ['14 根骨骼动画', '5 组动作直切', '4K 纹理 / 灰模 / 线框', '双精度馆藏模型'],
    status: 'live',
    url: 'https://user-shuyun.github.io/dunkleosteus/',
    accent: '#7FD4C4',
    template: 'generic',
    coverImage: './dunkleosteus/cover.jpg?v=abyssal',
    featured: true,
  },
  {
    id: 'pulse3d',
    title: 'Pulse3D · 3D 音乐可视化 MV 生成器',
    englishSubtitle: 'Audio visualizer',
    description: '让节拍驱动画面，把一首歌变成一段三维影像。',
    category: '实验室预告',
    tags: ['音乐可视化', '3D 动效'],
    status: 'planned',
    url: '',
    accent: '#AC8AFF',
    template: 'pulse',
  },
  {
    id: 'clipcard',
    title: 'ClipCard · 网页精美卡片 & 字幕拼图助手',
    englishSubtitle: 'Card composer',
    description: '把网页摘录与喜欢的台词，排成值得收藏的卡片。',
    category: '实验室预告',
    tags: ['网页卡片', '字幕拼图'],
    status: 'planned',
    url: '',
    accent: '#EFAE75',
    template: 'clip',
  },
]
