# 도트 스프라이트 사용표

모든 PNG는 투명 배경의 RGBA 아틀라스다. 프레임은 32px 격자에 맞추고, 동작에 필요한 폭과 높이를 확보한 큰 개체는 64px 또는 96px를 사용했다. PNG와 이름이 같은 JSON에 정확한 좌표 및 애니메이션 목록이 들어 있다.

| 구간 | 화면 시안 | 투명 PNG · 좌표 JSON | 주요 스프라이트 |
|---|---|---|---|
| 공용 UI·교육·조리 | 교육 카드의 작은 도트 컷 | [PNG](../assets/sprites/00-common.png) · [JSON](../assets/sprites/00-common.json) | 스톱워치, 손, 체크, 화살표, 싹, 온도계, 검수표, 도마, 보존식, 우유팩 열림·접힘, 잔반통, 숟가락, 팬, 김, 주방 벽·바닥 |
| 1 감자 크레인 | [시안](../assets/concepts/01-crane.png) | [PNG](../assets/sprites/01-crane.png) · [JSON](../assets/sprites/01-crane.json) | 집게 개폐, 레일·전동부·줄, 얼굴 없는 감자, 주인공 표정·회전, 나무 상자, 밭 타일, 흙먼지 |
| 2 배달길 잇기 | [시안](../assets/concepts/02-roads.png) | [PNG](../assets/sprites/02-roads.png) · [JSON](../assets/sprites/02-roads.json) | 직선·커브·T자 4방향, 농장, 미향중, 작은 트럭, 선택 테두리, 회전 표시, 경로 점 |
| 3 트럭 드리프트 | [시안](../assets/concepts/03-truck.png) | [PNG](../assets/sprites/03-truck.png) · [JSON](../assets/sprites/03-truck.json) | 정면 가까운 뒤태와 좌우 기울기, 제동, 바퀴 자국·먼지, 굽은길 표지, 논·수로·도로, 학교 |
| 4 식재료 소트 | [시안](../assets/concepts/04-sort.png) | [PNG](../assets/sprites/04-sort.png) · [JSON](../assets/sprites/04-sort.json) | 3칸 상자 개폐, 빈칸 표시, 감자·주인공·당근·양파, 작업대, 하역장 바닥, 납품구, 트럭 |
| 5 첫 식판에 배식 | [시안](../assets/concepts/05-serve.png) | [PNG](../assets/sprites/05-serve.png) · [JSON](../assets/sprites/05-serve.json) | 빈 반찬 칸이 있는 식판과 채운 식판, 빈 주걱·담긴 주걱, 조리원 2프레임, 학생 걷기 3프레임, 그림자·착지 표시 |
| 6 회오리 감자 식판 점프 | [시안](../assets/concepts/06-tray-jump.png) | [PNG](../assets/sprites/06-tray-jump.png) · [JSON](../assets/sprites/06-tray-jump.json) | 회오리 감자 기본·압축 2단계·점프·착지, 학생 3명 각 3프레임, 손에 드는 식판, 착지 선, 창문·식탁 |
| 7-1 몸속 에너지 슈팅 | [시안](../assets/concepts/07a-body.png) | [PNG](../assets/sprites/07a-body.png) · [JSON](../assets/sprites/07a-body.json) | 포도당 주인공, 이동 알갱이, 적혈구, 혈관벽·근육 쪽 타일, 근육세포 수신부, 에너지 표시 4종 |
| 7-2 잔반 굴리기 | [시안](../assets/concepts/07b-waste.png) | [PNG](../assets/sprites/07b-waste.png) · [JSON](../assets/sprites/07b-waste.json) | 잔반 덩어리 크기 3종 각 4회전, 밥·채소, 비닐·팩, 컨베이어, 발판, 투입문, 처리 탱크, 분리함 |

## 좌표 규칙

- `frames[키]`의 `x, y, w, h`는 이미지의 실제 픽셀 좌표다. `origin`은 프레임 안에서 씬 좌표에 맞추는 기준점이다.
- `points`는 부착과 판정을 위한 프레임 안 기준점이다. 이미지 크기를 바꿔 그리면 기준점에도 같은 배율을 적용한다.
- `animations[키]`는 `frames`, `frameMs`, `loop`를 갖는다. `loop`가 `false`면 마지막 프레임에서 멈춘다. 각 장면의 물리 충돌은 설정값과 접촉선을 사용한다.
- `catalog.json`의 `sheets`에는 파일명과 프레임 수가 있고 `colorPalette`에는 배경 제작에 쓸 색상 값이 있다. 그림은 정수 좌표에 놓고 Canvas의 `imageSmoothingEnabled`를 `false`로 둔다.

| 오브젝트 | 사용할 기준점 |
|---|---|
| 집게 | `cable`에 줄 끝, `grab`에 잡힌 감자 |
| 소트 상자 | `slot_0`·`slot_1`·`slot_2`에 재료 중심 |
| 배식 주걱과 식판 | `drop`과 `serving_target`의 월드 좌표로 타이밍 표시 |
| 학생과 움직이는 식판 | 학생 `hands`와 식판 `grip`을 일치시킨다. 식판 `surface_start`·`surface_end`가 횡스크롤의 착지 구간이다. |
| 근육세포 | `receiver`에 포도당 알갱이 도착 효과 |

```js
const f = atlas.frames[frameKey];
const left = Math.round(worldX - cameraX - f.origin.x * scale);
const top = Math.round(worldY - cameraY - f.origin.y * scale);
ctx.imageSmoothingEnabled = false;
ctx.drawImage(sheet, f.x, f.y, f.w, f.h, left, top, f.w * scale, f.h * scale);
```

주인공의 표정은 점눈 두 개와 짧은 입이다. 밭과 분류 상자에서 일반 감자는 점무늬만 사용한다. 식판 점프에서 학생을 좌우 반전할 때는 손과 식판 부착점도 함께 반전한다.
