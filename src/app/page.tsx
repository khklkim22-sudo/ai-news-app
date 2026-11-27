import { redirect } from "next/navigation";

// 루트 주소는 뉴스 목록(대시보드)으로 보낸다
export default function Home() {
  redirect("/dashboard");
}
