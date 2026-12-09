export type ProjectStatus = 'live' | 'building' | 'planned'
export type Cover = 'race' | 'vault' | 'omikuji' | 'pulse' | 'clip' | 'generic'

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
  featured?: boolean
}

// 同组按数组顺序展示；新分类会自动出现在筛选栏。
export const projects: Project[] = [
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
