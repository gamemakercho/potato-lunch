# 감자, 급식 갑니다!

감자 한 알이 밭에서 미향중 급식실까지 가는 모바일 타임어택 게임입니다. 여섯 공통 구간을 지나면 **한 입 따라가기**와 **남은 조각 따라가기** 중 하나를 선택할 수 있습니다. 두 길 모두 완주이며 최고 기록은 엔딩별로 저장됩니다. 4×4 배달길은 16개 배치를 섞어 한 판씩 내며, 각 판의 정답은 하나입니다. 정답 길은 8~11칸을 지나갑니다.

## 로컬에서 플레이

ZIP을 푼 뒤 `index.html`이 있는 폴더에서 아래 명령을 실행합니다.

```powershell
py -m http.server 8000
```

macOS나 Linux에서는 `python3 -m http.server 8000`을 실행합니다. 브라우저에서 [http://localhost:8000/](http://localhost:8000/)을 엽니다.

길게 누르는 조작은 화면 버튼이나 Space 키를 눌렀다 떼면 됩니다. 도로와 상자는 터치 또는 Tab/Enter로 조작합니다. 배식에서는 화살표가 초록 칸에 올 때 버튼을 눌러 밥, 국, 감자 반찬을 차례로 담아요. 전분 소화 리듬에서는 감자가 같은 색 테두리에 포개지는 순간 화면 아래 버튼을 터치해요. 왼쪽부터 포·도·당 소리가 납니다. 키보드로는 A / S / D 또는 ← / ↓ / →를 누릅니다. 식판 점프는 식탁 위에 놓인 까누의 식판에 착지하면 골인합니다. 메뉴의 일시정지 버튼이나 Esc로 게임을 멈출 수 있습니다. 결과 화면에서는 반대쪽 엔딩을 체험 기록으로 바로 플레이합니다.

## GitHub Pages에 게시

1. `index.html`, `style.css`, `js/`, `assets/`, `content/`, `.nojekyll`이 저장소 루트에 오도록 이 폴더의 내용을 올립니다.
2. 저장소의 **Settings → Pages**에서 **Build and deployment → Deploy from a branch**를 선택합니다.
3. 업로드한 브랜치(예를 들어 `main`)와 `/(root)`를 선택하고 **Save**를 누릅니다.
4. 게시가 끝나면 Pages 설정에 표시된 주소에서 게임을 엽니다. 프로젝트 주소는 보통 `https://<계정>.github.io/<저장소>/` 형식입니다. [GitHub Pages 공식 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

별도의 빌드 단계나 패키지 설치가 필요 없습니다.

## 제작 자료

- [CODEX_PROMPT.md](CODEX_PROMPT.md)에 전체 제작 기준을 보관했습니다.
- [assets/concepts](assets/concepts/)는 장면 배치 시안입니다.
- [assets/sprites](assets/sprites/)의 PNG와 JSON은 게임이 불러오는 아틀라스입니다.
- [content/levels.json](content/levels.json)과 [content/education.json](content/education.json)에 코스 조정값, 퍼즐 배치, 교육 카드와 출처가 있습니다.
