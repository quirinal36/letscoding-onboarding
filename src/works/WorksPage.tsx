import './works.css';

const workTypes = [
  {
    type: '게임 월드',
    title: '규칙을 설계하는 세계',
    body: '레벨, 움직임, 보상을 조합해 직접 플레이할 수 있는 경험을 만듭니다.',
    tone: 'coral',
  },
  {
    type: '인터랙티브 스토리',
    title: '선택으로 이어지는 이야기',
    body: '장면과 대화를 연결해 방문자의 선택에 반응하는 서사를 완성합니다.',
    tone: 'lavender',
  },
  {
    type: '웹사이트',
    title: '생각을 설명하는 화면',
    body: '정보의 순서와 시각 언어를 다듬어 나만의 주제를 또렷하게 전달합니다.',
    tone: 'mint',
  },
  {
    type: '로블록스 월드',
    title: '함께 탐험하는 공간',
    body: '공간, 오브젝트, 상호작용을 설계해 친구들과 경험할 수 있는 월드를 만듭니다.',
    tone: 'sunny',
  },
  {
    type: '데이터 아트',
    title: '숫자를 움직이는 표현',
    body: '관찰한 데이터를 색과 움직임으로 바꾸어 새로운 관점을 발견합니다.',
    tone: 'blue',
  },
  {
    type: '3D 공원',
    title: '조립하며 배우는 장면',
    body: '파스텔 모듈을 배치하고 규칙을 더해 자신만의 입체 공간을 완성합니다.',
    tone: 'green',
  },
];

export function WorksPage() {
  return (
    <main className="works-page">
      <header className="works-header">
        <a className="works-brand" href="/">
          <span aria-hidden="true" />
          렛츠코딩 라운지
        </a>
        <a className="works-create" href="/creator">
          내 작품 만들기
        </a>
      </header>

      <section className="works-hero" aria-labelledby="works-title">
        <p className="works-eyebrow">STUDENT CREATIVE WORLDS</p>
        <h1 id="works-title">학생 작품을 만나는 공간</h1>
        <p>
          공개 동의를 받은 실제 작품 데이터가 연결되기 전까지, 렛츠코딩에서 만들 수 있는 여섯 가지
          작품 유형을 먼저 소개합니다.
        </p>
      </section>

      <section className="works-grid" aria-label="작품 유형">
        {workTypes.map((work, index) => (
          <article className={`works-card works-card--${work.tone}`} key={work.type}>
            <div className="works-preview" aria-hidden="true">
              <span />
              <i />
              <b />
            </div>
            <p>{String(index + 1).padStart(2, '0')} · 작품 유형</p>
            <h2>{work.title}</h2>
            <strong>{work.type}</strong>
            <span>{work.body}</span>
          </article>
        ))}
      </section>

      <section className="works-next" aria-labelledby="works-next-title">
        <div>
          <p className="works-eyebrow">MAKE YOUR WORLD</p>
          <h2 id="works-next-title">다음 작품의 주인공이 되어보세요</h2>
          <p>브라우저에 안전하게 저장되는 3D 공원 제작 도구에서 바로 시작할 수 있어요.</p>
        </div>
        <a href="/creator">새 작품 만들기</a>
      </section>
    </main>
  );
}
