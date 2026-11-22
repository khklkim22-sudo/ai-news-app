// 기본 카테고리를 넣는다. 이미 있는 이름은 건너뛰므로 여러 번 실행해도 안전하다.
// 실행: node scripts/seed-categories.mjs
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local" });
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경변수가 설정되어 있지 않습니다.");
}

const DEFAULT_CATEGORIES = [
  {
    name: "모델/연구",
    description:
      "새 AI 모델 발표·업데이트, 벤치마크, 논문, 연구 성과, 학습·추론 기법 등 기술 자체에 관한 소식",
  },
  {
    name: "제품/서비스",
    description:
      "AI를 쓴 제품·앱·기능 출시와 업데이트, 기업의 AI 도입 사례, 개발자 도구, 하드웨어·기기",
  },
  {
    name: "투자/비즈니스",
    description:
      "투자 유치, 인수합병, 기업 실적, 파트너십, 인력 이동, 시장 경쟁 등 돈과 회사에 관한 소식",
  },
  {
    name: "정책/규제",
    description:
      "정부 정책·법률·규제, 소송, 저작권, 안전·윤리 논쟁, 국가 간 AI 경쟁과 수출 통제",
  },
  {
    name: "기타",
    description: "위 카테고리 어디에도 뚜렷하게 들어가지 않는 소식",
  },
];

const sql = neon(process.env.DATABASE_URL);
for (const { name, description } of DEFAULT_CATEGORIES) {
  const rows = await sql`
    insert into categories (name, description) values (${name}, ${description})
    on conflict (name) do nothing
    returning id`;
  console.log(rows.length > 0 ? `추가: ${name}` : `이미 있음: ${name}`);
}
