# 새알 · Saeal

**친구들과 한 해의 목표를 담아 두고, 약속한 날 함께 여는 타임캡슐**  
A time capsule for the goals you and your friends want to share later.

[새알 열기 · Try Saeal](https://saehae-capsule.saehae-capsule.workers.dev/) · [한국어](#한국어) · [English](#english)

![목표 쪽지가 담긴 새알 캡슐 · The Saeal capsule filled with notes](public/saeal-share.png)

## 한국어

단톡방에 “우리 올해 뭐 해볼까?” 하고 물어보는 대신, 각자 답을 적어 두고 나중에 한꺼번에 펼쳐 보세요. 가입 없이 초대 링크 하나로 시작할 수 있어요. 상단의 **한국어 / EN** 버튼으로 언어를 바꾸면 이 브라우저에서 선택을 기억해요.

1. **캡슐 만들기** — 이름, 참여 인원(본인 포함 2~15명), 개봉일을 정하고 초대 링크를 단톡방에 보내세요.
2. **목표 담기** — 닉네임과 분기별 목표 네 개를 적어 제출하세요. 기다리는 동안에는 누가 제출했는지 볼 수 있어요.
3. **모두 OK 하기** — 한국 시간으로 개봉일 0시가 지나고 전원이 제출해야 OK를 누를 수 있어요. 한 명이라도 동의하지 않으면 캡슐은 계속 닫혀 있어요.
4. **캡슐 열기** — 마지막 친구가 동의하면 열기 버튼이 나타나요. 각자 버튼을 눌러 캡슐이 터지는 순간과 친구들의 목표를 확인하세요.

**다른 모임에서 목표 다시 쓰기** — 제출할 때 사본 저장을 선택하면 이 브라우저에 닉네임과 목표 한 세트가 남아요. 다른 캡슐에서 **저장한 목표 가져오기**를 눌러 필요한 항목만 고르고 수정하세요. 같은 브라우저를 쓰는 사람도 사본을 볼 수 있어요. **이용 방법**에서 사본을 삭제해도 제출한 캡슐은 그대로예요.

### 링크와 개인 코드

초대 링크를 가진 사람은 빈자리가 있으면 참여할 수 있고, 개봉 조건이 충족되면 누구나 목표를 볼 수 있어요. 초대할 친구에게만 공유하세요.

제출한 브라우저에 참여 키가 저장돼요. 다른 기기로 옮길 때는 QR이나 개인 코드를 사용하세요. 이 코드가 있으면 대신 동의할 수 있으니 단톡방에 올리지 마세요. 연결된 기기와 코드를 모두 잃으면 복구할 수 없어요. 다른 브라우저로 중복 참여하는 것도 가능해요.

목표는 저장소 관리자가 읽을 수 있어요. 처음 연 날로부터 1년 동안 열람할 수 있고, 한 번도 열지 않은 방은 자동으로 만료되지 않아요.

### 코드 이용 안내

새알은 친구들과 무료로 즐기고, 코드를 보며 배울 수 있도록 공개한 프로젝트예요. 버그 제보와 개선 제안도 환영합니다.

- **허용** — 개인 학습과 수정, 직접 초대한 친구들만 쓰는 비상업적 비공개 운영, 원본 저장소에 기여하기 위한 포크와 풀 리퀘스트
- **사전 서면 허락 필요** — 상업화, 광고 수익화, 무료를 포함한 복제 서비스 공개 운영, 허용 범위 밖의 재배포, 다른 프로젝트에서 로고나 일러스트 등 디자인 자료 재사용

복사본에 라이선스와 저작권 고지를 유지해 주세요. [전체 이용 조건](LICENSE) · [허락 및 협업 문의](https://www.instagram.com/glitch.architect/)

### 개발 및 비공개 배포

Node.js 22.13 이상에서 아래 명령을 실행하세요. 테스트는 메모리 SQLite와 모의 Turnstile 응답을 사용하므로 Cloudflare 계정이 필요 없어요.

```sh
npm ci
npm test
```

아래 명령만으로는 접근이 제한되지 않습니다. 배포 전에 호스트에 접근 제어를 설정하고, 기본 주소와 미리보기 주소로도 외부인이 접속할 수 없는지 확인하세요. 방 초대 링크만으로는 새 방 생성 화면을 보호할 수 없습니다.

새로 배포할 때는 Cloudflare Workers, D1, Turnstile을 사용합니다.

```sh
cp wrangler.example.jsonc wrangler.jsonc
npx wrangler@4 login
npx wrangler@4 d1 create saehae-goals
```

생성된 D1 ID를 설정 파일의 `database_id`에 입력하세요. 배포할 호스트를 Turnstile에 등록하고 공개 사이트 키를 `SITE_KEY`에 넣으세요. 링크 미리보기용 `public/index.html`의 `og:image`도 새 주소로 변경하세요.

```sh
npx wrangler@4 d1 execute saehae-goals --remote --file=cf/schema.sql
npx wrangler@4 deploy
npx wrangler@4 secret put TURNSTILE_SECRET
```

마지막 명령에서 비밀키를 입력해야 방 생성이 작동합니다. 운영 설정과 비밀키는 Git에 올리지 마세요.

Workers는 한국 시간 기준 IP당 하루 5개, 전체 하루 1,000개, 보관 중 최대 20,000개로 방 생성을 제한합니다. 비용 상한을 보장하지는 않습니다. 만료된 방은 15분마다 최대 200개씩 삭제합니다.

#### GitHub 자동 배포

Workers Builds에서 운영 브랜치를 `main`으로 정하고 빌드 변수에 `D1_DATABASE_ID`와 `SITE_KEY`를 등록하세요. 빌드 명령 `npm test && node cf/build-config.js`는 테스트 통과 후 배포 설정을 생성해요. 배포 명령은 `npx wrangler deploy`예요. `TURNSTILE_SECRET`은 Worker 런타임 비밀값으로만 관리하세요.

## English

Send one link to your group chat and save everyone's answers to “What do we want to do this year?” for a future date. No account is required. Use **한국어 / EN** at the top to switch between Korean and English. Your browser remembers your choice.

1. **Create a capsule.** Choose a name, a group size of 2–15 including yourself, and an opening date. Share the invitation link with your friends.
2. **Seal your goals.** Add a nickname and one goal for each quarter. While you wait, you can see who has submitted.
3. **Give the OK.** Approval starts once everyone has submitted and the clock reaches midnight in Korea (UTC+9) on the chosen date. The capsule stays closed until everyone agrees.
4. **Open together.** The last approval unlocks the open button. Each friend taps it to watch the capsule pop and read the group's goals.

**Reuse goals with another group** — When you submit, you can save one copy of your nickname and goals in this browser. In another capsule, choose **Use saved goals**, select individual items and edit them before submitting. Anyone using this browser can see the copy. Delete it under **How it works** without affecting submitted capsules.

### Links and personal codes

Anyone with the invitation link can fill an available spot or read the goals once the group unlocks the capsule. Share it only with your group.

Your browser saves a participation key. Use the QR or personal code to connect another device. Keep it private because anyone with the code can approve on your behalf. Losing every connected browser and the code means losing access to your identity. A different browser can also submit as another participant.

Database administrators can read stored goals. Rooms expire one year after the first opening. Unopened rooms have no automatic expiry.

### Using the source

Saeal is free to enjoy with friends. We share the source so you can learn from it. Bug reports and improvements are welcome.

- **Allowed** — Personal study and modifications, private noncommercial hosting for friends you invite, and forks and pull requests to contribute upstream.
- **Ask for written permission first** — Commercial use, advertising revenue, running a public copy even for free, redistribution beyond the permitted uses, or reusing design assets such as the logo or illustrations in another project.

Keep the license and copyright notices with your copies. [Full terms](LICENSE) · [Permissions and collaborations](https://www.instagram.com/glitch.architect/)

### Development and private deployment

With Node.js 22.13 or later, run the tests against in-memory SQLite and a mocked Turnstile response. No Cloudflare account is needed for testing.

```sh
npm ci
npm test
```

The commands below do not restrict access. Set up access controls before deploying and verify that outsiders cannot reach the app through default or preview URLs. A room invitation link alone does not protect the room creation page.

To host your own instance on Cloudflare Workers, start by creating a D1 database.

```sh
cp wrangler.example.jsonc wrangler.jsonc
npx wrangler@4 login
npx wrangler@4 d1 create saehae-goals
```

Set `database_id` in the copied config to the returned ID. Register the deployment hostname in Turnstile and set `SITE_KEY` to the public site key. Update `og:image` in `public/index.html` to point to your own share image URL.

```sh
npx wrangler@4 d1 execute saehae-goals --remote --file=cf/schema.sql
npx wrangler@4 deploy
npx wrangler@4 secret put TURNSTILE_SECRET
```

Enter your Turnstile secret at the final prompt to enable room creation. Keep production settings and secrets out of Git.

The Worker limits creation to 5 rooms per IP per Korean calendar day, 1,000 per day overall, and 20,000 stored rooms. These limits do not cap spending. Scheduled cleanup removes up to 200 expired rooms every 15 minutes.

#### Automatic deployment from GitHub

In Workers Builds, select `main` for production and set the build variables `D1_DATABASE_ID` and `SITE_KEY`. Use `npm test && node cf/build-config.js` to generate the deployment config after tests pass. Set the deploy command to `npx wrangler deploy`. Keep `TURNSTILE_SECRET` exclusively in the Worker’s runtime secrets.

## 라이선스 · License

[새알 소스 공개 라이선스 1.0 · Saeal Source Available License 1.0](LICENSE) © 2026 [Hoodess](https://github.com/Hoodess)

GitHub 약관에 따른 열람과 포크는 허용됩니다. 제3자 자료는 각 라이선스를 따릅니다.

Viewing and forking under GitHub’s terms remain allowed. Third-party materials retain their own licenses.

QR 코드 번들 · Bundled QR library — [qrcode 1.5.4 license](public/qr-license.txt)
