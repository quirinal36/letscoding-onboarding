export interface LoungeWork {
  title: string;
  author: string;
  category: string;
  href: string;
  image: string;
}

const lounge = 'https://lounge.letscoding.kr';

export const loungeWorks: LoungeWork[] = [
  {
    title: '태안: 서해안의 기적',
    author: '모터',
    category: '웹 게임',
    href: `${lounge}/works/adam5102/storygame`,
    image: '/scroll-world/works/01-taean.webp',
  },
  {
    title: '숫자 클릭',
    author: '고등학생되기싫어',
    category: '블록 코딩',
    href: `${lounge}/works/moon/click-on-number`,
    image: '/scroll-world/works/02-number-click.webp',
  },
  {
    title: '우주 닷지',
    author: '하하',
    category: '웹 게임',
    href: `${lounge}/works/yuuuuuh/orbit-runner`,
    image: '/scroll-world/works/03-orbit-runner.webp',
  },
  {
    title: 'Word Racing',
    author: '나나쌤',
    category: '웹 게임',
    href: `${lounge}/works/nana/word-racing`,
    image: '/scroll-world/works/04-word-racing.webp',
  },
  {
    title: '쿠키 클릭커',
    author: '송마우스',
    category: '웹 게임',
    href: `${lounge}/works/song-woojun/works-ujunsong-game`,
    image: '/scroll-world/works/05-cookie-clicker.webp',
  },
  {
    title: 'GRAPH MATCH',
    author: 'aaron11',
    category: '웹 게임',
    href: `${lounge}/works/aaron/graph-match`,
    image: '/scroll-world/works/06-graph-match.webp',
  },
  {
    title: '세상을 만드세요.',
    author: '갔네',
    category: '웹 게임',
    href: `${lounge}/works/happywoowoo/w-d`,
    image: '/scroll-world/works/07-build-world.webp',
  },
  {
    title: 'Gamzaissac',
    author: '감자',
    category: '웹 게임',
    href: `${lounge}/works/woojin/gamzaissac`,
    image: '/scroll-world/works/08-gamzaissac.webp',
  },
  {
    title: '네온 오버드라이브',
    author: '최최최최최최슈퍼',
    category: '웹 게임',
    href: `${lounge}/works/seuolstationnewspaperthief/neonoverdrive-game`,
    image: '/scroll-world/works/09-neon-overdrive.webp',
  },
  {
    title: '시간의 지도',
    author: '송마우스',
    category: '웹사이트',
    href: `${lounge}/works/song-woojun/time-history`,
    image: '/scroll-world/works/10-time-map.webp',
  },
];
