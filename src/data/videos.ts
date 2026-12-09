export interface VideoWork {
  id: string
  title: string
  englishSubtitle: string
  description: string
  category: string
  duration: string
  tags: string[]
  accent: string
  videoSrc: string
  posterSrc: string
  relatedUrl?: string
  relatedLabel?: string
}

export const videos: VideoWork[] = [
  {
    id: 'apexline-racing',
    title: 'APEXLINE · 极线 3D 赛车实机演示',
    englishSubtitle: 'Game showcase',
    description: '免下载、电脑浏览器秒开的 3D 复古街机赛车全亮点拆解：四大赛道、三视角漂移、混沌大逃杀与好友幽灵挑战口令。',
    category: '实机演示',
    duration: '02:47',
    tags: ['网页 3D 赛车', '四大赛道', '混沌大逃杀', '幽灵口令'],
    accent: '#FF5E1A',
    videoSrc: './videos/apexline-racing.mp4',
    posterSrc: './videos/apexline-racing.jpg',
    relatedUrl: 'https://user-shuyun.github.io/3d-racing-game/',
    relatedLabel: '一键试玩 3D 赛车',
  },
  {
    id: 'salt-time-travel',
    title: '带一箱精盐穿越回古代，真能富可敌国吗？',
    englishSubtitle: 'History what-if',
    description: '手握雪白现代精盐回到古代，究竟是一夜暴富，还是刚出摊就被官盐专卖律法拿捏？硬核拆解古代盐铁专营真相。',
    category: '历史脑洞',
    duration: '04:07',
    tags: ['古代盐政', '穿越脑洞', '电影感动画', '硬核科普'],
    accent: '#F59E0B',
    videoSrc: './videos/salt-time-travel.mp4',
    posterSrc: './videos/salt-time-travel.jpg',
  },
  {
    id: 'ancient-hygiene',
    title: '古人没有牙膏和洗发水，平时怎么讲卫生？',
    englishSubtitle: 'Ancient life',
    description: '翻开《千金方》《梦粱录》与真实出土文物，围观老祖宗的杨柳枝刷牙、宋代植毛牙刷、贵族香药澡豆与法定休沐假。',
    category: '历史科普',
    duration: '03:40',
    tags: ['古代生活', '宋代牙刷', '香药澡豆', '趣味科普'],
    accent: '#10B981',
    videoSrc: './videos/ancient-hygiene.mp4',
    posterSrc: './videos/ancient-hygiene.jpg',
  },
]
