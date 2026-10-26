import { FloodHome } from "../common/FloodHome";
import type { HomeDataSource } from "./homeData";
export function CitizenHome({ dataSource }: { dataSource?: HomeDataSource }) {
  return <FloodHome dataSource={dataSource} />;
}
