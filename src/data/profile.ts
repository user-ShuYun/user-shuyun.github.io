export type SocialKind = 'github' | 'bilibili' | 'xiaohongshu' | 'mail' | 'qr'

interface SocialLink {
  kind: SocialKind
  label: string
  url: string
}

export const profile = {
  siteName: 'SHUYUN LAB',
  subtitle: '个人互动实验室',
  nickname: '舒韫',
  description: '把奇思妙想变成零门槛的在线体验。免费、纯前端，打开即玩。',
  about: '持续用 AI 打造免费好玩的独立 Web 工具与 3D 互动体验。',
  siteUrl: 'https://user-shuyun.github.io/',
  featuredGameId: 'apexline',
  socials: [
    { kind: 'github', label: 'GitHub', url: 'https://github.com/user-shuyun' },
    { kind: 'bilibili', label: '哔哩哔哩', url: '' },
    { kind: 'xiaohongshu', label: '小红书', url: '' },
    { kind: 'mail', label: '邮箱', url: '' }, // 例如 mailto:you@example.com
    // 二维码放入 public/，在此填写 ./wechat-qr.png 或 ./support-qr.png。
    { kind: 'qr', label: '公众号', url: '' },
    { kind: 'qr', label: '赞赏', url: '' },
  ] satisfies SocialLink[],
}
