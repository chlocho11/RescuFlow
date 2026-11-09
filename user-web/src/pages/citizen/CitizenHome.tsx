import { FloodHome } from "../common/FloodHome";
import type { HomeDataSource } from "./homeData";
export function CitizenHome({ dataSource }: { dataSource?: HomeDataSource }) {
  const preview = import.meta.env.DEV && !import.meta.env.VITE_SUPABASE_URL && !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return <FloodHome dataSource={dataSource} showLocationForecast={!dataSource && !preview} />;
}
